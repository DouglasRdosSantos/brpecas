// database/pedidos.js
// Criação e consulta de pedidos (RF07).
//
// Como em usuarios.js: num sistema real isto roda no servidor. Por isso o pedido
// NÃO confia nos preços e no frete que a tela mostrou: busca tudo de novo no banco
// e refaz as contas na hora de gravar.
import { conectarDB } from "./db";
import { enviarEmail } from "./emails";
import { calcularFrete } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { limparChassi, validarChassi, validarCNPJ, validarCPF } from "../utils/validacoes";

export const STATUS_INICIAL = "Pendente de pagamento";

// Número que o cliente vê: "BR-000007"
const gerarNumero = (id) => `BR-${String(id).padStart(6, "0")}`;

const arredondar = (valor) => Math.round(valor * 100) / 100;

// Cria o pedido. "itens" é o carrinho: [{ id, quantidade }].
// Devolve { ok: true, id } ou { ok: false, erro }.
export const criarPedido = async ({ usuarioId, itens, endereco, modalidadeFrete, chassi }) => {
  const db = await conectarDB();

  const usuario = await db.get("usuarios", usuarioId);
  if (!usuario || usuario.perfil !== "cliente") {
    return { ok: false, erro: "Entre com uma conta de cliente para comprar." };
  }
  if (itens.length === 0) return { ok: false, erro: "Seu carrinho está vazio." };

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

  // Transação: baixar o estoque e gravar o pedido acontecem JUNTOS.
  // Se algo der errado no meio, o banco desfaz tudo (nada fica pela metade).
  const transacao = db.transaction(["pecas", "pedidos"], "readwrite");
  const tabelaPecas = transacao.objectStore("pecas");

  const cancelar = async (erro) => {
    transacao.abort();
    await transacao.done.catch(() => {}); // o abort faz o "done" falhar: é o esperado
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
      quantidade: item.quantidade,
      subtotal: arredondar(peca.preco * item.quantidade),
    });
    await tabelaPecas.put({ ...peca, estoque: peca.estoque - item.quantidade });
  }

  const subtotal = arredondar(linhas.reduce((soma, linha) => soma + linha.subtotal, 0));
  const pedido = {
    usuario_id: usuarioId,
    itens: linhas,
    endereco,
    frete,
    chassi: chassiLimpo || null,
    subtotal,
    total: arredondar(subtotal + frete.valor),
    status: STATUS_INICIAL,
    criado_em: new Date().toISOString(),
  };

  const tabelaPedidos = transacao.objectStore("pedidos");
  const id = await tabelaPedidos.add(pedido);
  await tabelaPedidos.put({ ...pedido, id, numero: gerarNumero(id) });
  await transacao.done;

  await enviarEmail({
    para: usuario.email,
    assunto: `Recebemos seu pedido ${gerarNumero(id)}`,
    texto: `Olá, ${usuario.nome}! Seu pedido de ${formatarPreco(pedido.total)} foi registrado e está aguardando o pagamento.`,
    link: `/pedidos/${id}`,
    textoLink: "Ver o pedido",
  });

  return { ok: true, id };
};

// Busca um pedido, mas só se ele for deste cliente (ninguém vê pedido dos outros)
export const buscarPedido = async (id, usuarioId) => {
  const numero = Number(id);
  if (!Number.isInteger(numero)) return undefined;

  const db = await conectarDB();
  const pedido = await db.get("pedidos", numero);
  return pedido?.usuario_id === usuarioId ? pedido : undefined;
};
