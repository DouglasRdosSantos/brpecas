// database/pedidos.js
// Criação e consulta de pedidos (RF07), com cupom ou vale-presente (RF09).
//
// Como em usuarios.js: num sistema real isto roda no servidor. Por isso o pedido
// NÃO confia nos preços e no frete que a tela mostrou: busca tudo de novo no banco
// e refaz as contas na hora de gravar.
import { conectarDB, desfazerTransacao } from "./db";
import { avisarClienteDoPedido } from "./emails";
import { calcularFrete } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { arredondar } from "../utils/numeros";
import { STATUS } from "../utils/statusPedido";
import { limparChassi, validarChassi, validarCNPJ, validarCPF } from "../utils/validacoes";
import { calcularDesconto, limparCodigo, motivoRecusa } from "../utils/cupons";
import { completarGarantias } from "./devolucoes";

// Número que o cliente vê: "BR-000007"
const gerarNumero = (id) => `BR-${String(id).padStart(6, "0")}`;

// Cria o pedido. "itens" é o carrinho: [{ id, quantidade }].
// codigoCupom (RF09) é opcional: cupom de desconto ou vale-presente.
// Devolve { ok: true, id } ou { ok: false, erro }.
export const criarPedido = async ({
  usuarioId,
  itens,
  endereco,
  modalidadeFrete,
  chassi,
  codigoCupom = "",
}) => {
  const db = await conectarDB();

  const usuario = await db.get("usuarios", usuarioId);
  if (!usuario || usuario.perfil !== "cliente") {
    return { ok: false, erro: "Entre com uma conta de cliente para comprar." };
  }
  if (!Array.isArray(itens) || itens.length === 0) return { ok: false, erro: "Seu carrinho está vazio." };

  // A quantidade precisa ser um número inteiro de 1 para cima.
  // O carrinho fica no navegador, e quem souber mexer pode trocar por -3 ou 1.5:
  // sem esta conferência, o estoque SUBIRIA e o total ficaria negativo.
  if (itens.some((item) => !Number.isInteger(item.quantidade) || item.quantidade < 1)) {
    return { ok: false, erro: "Há uma quantidade inválida no carrinho. Confira o carrinho e tente de novo." };
  }

  // RN-02: antes da PRIMEIRA compra, confere o CPF/CNPJ de novo
  const pedidosAnteriores = await db.countFromIndex("pedidos", "usuario_id", usuarioId);
  const documentoOk =
    usuario.tipo_documento === "CNPJ" ? validarCNPJ(usuario.documento) : validarCPF(usuario.documento);
  if (pedidosAnteriores === 0 && !documentoOk) {
    return {
      ok: false,
      erro: `Não conseguimos validar o ${usuario.tipo_documento} da sua conta. Fale com o atendimento.`,
    };
  }

  // RN-04: o chassi é opcional, mas se for informado precisa ser válido
  const chassiLimpo = limparChassi(chassi);
  if (chassiLimpo !== "" && !validarChassi(chassiLimpo)) {
    return { ok: false, erro: "O chassi informado é inválido." };
  }

  // O frete é recalculado aqui (não usamos o valor que veio da tela)
  const unidades = itens.reduce((soma, item) => soma + item.quantidade, 0);
  const frete = calcularFrete(endereco?.cep, unidades).find((opcao) => opcao.id === modalidadeFrete);
  if (!frete) return { ok: false, erro: "Escolha o endereço e a forma de entrega." };

  // Transação: baixar o estoque, contar o uso do cupom e gravar o pedido acontecem JUNTOS.
  // Se algo der errado no meio, o banco desfaz tudo (nada fica pela metade).
  const transacao = db.transaction(["pecas", "pedidos", "cupons"], "readwrite");
  const tabelaPecas = transacao.objectStore("pecas");

  // Desiste do pedido: o estoque já baixado das peças anteriores volta sozinho
  const cancelar = async (erro) => {
    await desfazerTransacao(transacao);
    return { ok: false, erro };
  };

  const linhas = [];
  for (const item of itens) {
    const peca = await tabelaPecas.get(item.id);
    // Conferimos de novo aqui: a peça pode ter sido inativada (RF12) depois de ir para o carrinho
    if (!peca || peca.ativo === false) {
      return cancelar("Uma das peças do carrinho não está mais à venda.");
    }
    if (item.quantidade > peca.estoque) {
      return cancelar(`${peca.nome}: só temos ${peca.estoque} em estoque. Ajuste o carrinho.`);
    }
    if (peca.item_seguranca && item.quantidade % 2 !== 0) {
      return cancelar(`${peca.nome} é vendido somente em pares.`); // RN-03
    }

    linhas.push({
      peca_id: peca.id,
      codigo: peca.codigo,
      nome: peca.nome,
      preco: peca.preco, // o preço fica "congelado" no pedido
      garantia_meses: peca.garantia_meses, // RF15: a garantia que valia na compra
      quantidade: item.quantidade,
      subtotal: arredondar(peca.preco * item.quantidade),
    });
    await tabelaPecas.put({ ...peca, estoque: peca.estoque - item.quantidade });
  }

  const subtotal = arredondar(linhas.reduce((soma, linha) => soma + linha.subtotal, 0));

  // RF09: confere o código DE NOVO aqui dentro da transação (validade, limite, se está ativo).
  // Entre a tela e este momento, outro cliente pode ter usado a última vaga do cupom.
  let cupomUsado = null;
  let desconto = 0;
  const codigo = limparCodigo(codigoCupom);
  if (codigo !== "") {
    const tabelaCupons = transacao.objectStore("cupons");
    const cupom = await tabelaCupons.index("codigo").get(codigo);
    const motivo = motivoRecusa(cupom);
    // cupomRecusado: avisa a tela para tirar o cupom do resumo
    if (motivo) return { ...(await cancelar(`Cupom ${codigo}: ${motivo}`)), cupomRecusado: true };

    desconto = calcularDesconto(cupom, subtotal);
    // O pedido guarda uma CÓPIA do cupom: se a loja editar o cupom depois, o pedido não muda
    cupomUsado = { codigo: cupom.codigo, categoria: cupom.categoria, tipo: cupom.tipo, valor: cupom.valor };
    await tabelaCupons.put({ ...cupom, usos: cupom.usos + 1 });
  }

  const pedido = {
    usuario_id: usuarioId,
    itens: linhas,
    endereco,
    frete,
    chassi: chassiLimpo || null,
    subtotal,
    cupom: cupomUsado,
    desconto,
    // O desconto vale sobre as peças; o frete é cobrado inteiro
    total: arredondar(subtotal - desconto + frete.valor),
    status: STATUS.pendente,
    criado_em: new Date().toISOString(),
  };

  // O número "BR-000007" sai do id, e o id só existe depois do add: por isso gravamos duas vezes
  const tabelaPedidos = transacao.objectStore("pedidos");
  const id = await tabelaPedidos.add(pedido);
  const gravado = { ...pedido, id, numero: gerarNumero(id) };
  await tabelaPedidos.put(gravado);
  await transacao.done;

  await avisarClienteDoPedido(
    db,
    gravado,
    `Recebemos seu pedido ${gravado.numero}`,
    `Seu pedido de ${formatarPreco(gravado.total)} foi registrado e está aguardando o pagamento.`
  );

  return { ok: true, id };
};

// RF11: os pedidos de um cliente, do mais recente ao mais antigo.
// Usa o índice "usuario_id" (criado no db.js): o banco já entrega só os pedidos
// deste cliente, sem precisar ler a tabela inteira e filtrar.
export const listarPedidosDoCliente = async (usuarioId) => {
  const db = await conectarDB();
  const pedidos = await db.getAllFromIndex("pedidos", "usuario_id", usuarioId);
  // O índice devolve em ordem de id (do mais antigo ao mais novo): invertemos
  return pedidos.reverse();
};

// Busca um pedido, mas só se ele for deste cliente (ninguém vê pedido dos outros)
export const buscarPedido = async (id, usuarioId) => {
  const numero = Number(id);
  if (!Number.isInteger(numero)) return undefined;

  const db = await conectarDB();
  const pedido = await db.get("pedidos", numero);
  if (pedido?.usuario_id !== usuarioId) return undefined;
  // RF15: a página mostra os prazos de garantia de cada item
  return await completarGarantias(db, pedido);
};
