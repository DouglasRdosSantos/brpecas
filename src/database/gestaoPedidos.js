// database/gestaoPedidos.js
// Gestão de pedidos pelo administrador (RF13): listar, mudar a situação,
// informar o rastreio, cancelar e registrar a conferência do chassi (RN-04).
//
// Como nos outros arquivos de database: num sistema real isto roda no servidor.
// Por isso toda função confere de novo se quem pediu é mesmo um administrador.
import { conectarDB } from "./db";
import { enviarEmail } from "./emails";
import { devolverUsoCupom } from "./cupons";
import { completarGarantias } from "./devolucoes";
import { STATUS, devolverEstoque } from "./pagamentos";
import { formatarPreco } from "../utils/formatarPreco";

// ---------- Regras (funções puras, usadas também pelas telas) ----------

// Caminho de um pedido depois do pagamento. O admin avança um passo por vez,
// para não pular etapas (ex.: marcar "Entregue" um pedido que nem foi enviado).
// "Pendente de pagamento" → "Pago" quem muda é o pagamento (RF08), não o admin.
export const PROXIMO_STATUS = {
  [STATUS.pago]: STATUS.separacao,
  [STATUS.separacao]: STATUS.enviado,
  [STATUS.enviado]: STATUS.entregue,
};

// Dá para cancelar até o pedido sair para entrega
const PODE_CANCELAR = [STATUS.pendente, STATUS.pago, STATUS.separacao];
export const podeCancelar = (pedido) => PODE_CANCELAR.includes(pedido.status);

// RN-04: a conferência do chassi pode ser registrada (ou corrigida) até o envio
export const podeConferirChassi = (pedido) => Boolean(pedido.chassi) && podeCancelar(pedido);

// RN-04: o cliente informou o chassi e a equipe ainda não conferiu
export const faltaConferirChassi = (pedido) =>
  Boolean(pedido.chassi) && !pedido.conferencia_chassi;

// Código de rastreio: só letras e números. Os Correios usam 13 (ex.: AB123456789BR),
// mas transportadoras usam outros tamanhos, então aceitamos de 8 a 30.
export const limparRastreio = (codigo) => String(codigo ?? "").toUpperCase().replace(/\s/g, "");
export const validarRastreio = (codigo) => /^[A-Z0-9]{8,30}$/.test(limparRastreio(codigo));

// ---------- Funções de apoio ----------

const ERRO_ACESSO = { ok: false, erro: "Só o administrador pode fazer isso. Entre de novo." };

const ehAdmin = async (db, adminId) => (await db.get("usuarios", adminId))?.perfil === "admin";

// Cada mudança feita pela loja fica guardada no pedido (quem, quando e o quê)
const comHistorico = (pedido, adminId, descricao) => ({
  ...pedido,
  historico: [
    ...(pedido.historico ?? []),
    { descricao, admin_id: adminId, em: new Date().toISOString() },
  ],
});

// Lê o pedido de novo DENTRO da transação e só grava se a regra deixar.
// Assim, se o cliente cancelou ou pagou enquanto o admin olhava a tela,
// a mudança do admin não apaga a do cliente (mesma ideia do pagamentos.js).
// "mudar" recebe o pedido atual e devolve o pedido novo, ou { erro } se não pode.
const alterarPedido = async (db, pedidoId, mudar) => {
  const transacao = db.transaction("pedidos", "readwrite");
  const atual = await transacao.store.get(Number(pedidoId));

  const resultado = atual ? mudar(atual) : { erro: "Pedido não encontrado." };
  if (resultado.erro) {
    await transacao.done;
    return { ok: false, erro: resultado.erro };
  }

  await transacao.store.put(resultado);
  await transacao.done;
  return { ok: true, pedido: resultado };
};

const avisarCliente = async (db, pedido, assunto, texto) => {
  const cliente = await db.get("usuarios", pedido.usuario_id);
  if (!cliente) return;
  await enviarEmail({
    para: cliente.email,
    assunto,
    texto: `Olá, ${cliente.nome}! ${texto}`,
    link: `/pedidos/${pedido.id}`,
    textoLink: "Ver o pedido",
  });
};

// ---------- Consultas ----------

// Todos os pedidos, do mais novo para o mais antigo, com o nome do cliente
export const listarTodosPedidos = async (adminId) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return [];

  const [pedidos, usuarios] = await Promise.all([db.getAll("pedidos"), db.getAll("usuarios")]);
  // Map: tabela "id → nome" para achar o nome do cliente sem percorrer a lista toda vez
  const nomes = new Map(usuarios.map((usuario) => [usuario.id, usuario.nome]));

  return pedidos
    .map((pedido) => ({ ...pedido, cliente_nome: nomes.get(pedido.usuario_id) ?? "Cliente removido" }))
    .reverse(); // o id cresce a cada pedido, então inverter deixa o mais novo primeiro
};

// Um pedido com os dados de contato do cliente (a loja precisa deles; o cliente não vê isso)
export const buscarPedidoAdmin = async (pedidoId, adminId) => {
  const numero = Number(pedidoId);
  if (!Number.isInteger(numero)) return undefined;

  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return undefined;

  const pedido = await db.get("pedidos", numero);
  if (!pedido) return undefined;

  const cliente = await db.get("usuarios", pedido.usuario_id);
  return {
    ...(await completarGarantias(db, pedido)), // RF15: garantia de cada item
    // Só o necessário para falar com o cliente: nada de senha ou documento
    cliente: cliente
      ? { nome: cliente.nome, email: cliente.email, celular: cliente.celular }
      : null,
  };
};

// ---------- Ações do administrador ----------

// Avança para a próxima situação. Para "Enviado", exige o código de rastreio
// e, se o cliente informou o chassi, a conferência registrada (RN-04).
export const avancarStatus = async (adminId, pedidoId, rastreio = "") => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const resultado = await alterarPedido(db, pedidoId, (atual) => {
    const proximo = PROXIMO_STATUS[atual.status];
    if (!proximo) {
      return { erro: `Um pedido "${atual.status}" não pode avançar.` };
    }

    const mudancas = { status: proximo };
    // RF15: a data da entrega conta o prazo de arrependimento (7 dias) e o da garantia
    if (proximo === STATUS.enviado) mudancas.enviado_em = new Date().toISOString();
    if (proximo === STATUS.entregue) mudancas.entregue_em = new Date().toISOString();
    if (proximo === STATUS.enviado) {
      if (faltaConferirChassi(atual)) {
        return { erro: "Registre a conferência do chassi (RN-04) antes de enviar." };
      }
      if (!validarRastreio(rastreio)) {
        return { erro: "Informe o código de rastreio: de 8 a 30 letras e números." };
      }
      mudancas.rastreio = limparRastreio(rastreio);
    }

    return comHistorico({ ...atual, ...mudancas }, adminId, `Situação alterada para "${proximo}"`);
  });
  if (!resultado.ok) return resultado;

  const { pedido } = resultado;
  const textos = {
    [STATUS.separacao]: `Estamos separando as peças do pedido ${pedido.numero}.`,
    [STATUS.enviado]: `O pedido ${pedido.numero} foi enviado! Código de rastreio: ${pedido.rastreio}.`,
    [STATUS.entregue]: `O pedido ${pedido.numero} foi entregue. Obrigado por comprar na BR Peças!`,
  };
  await avisarCliente(db, pedido, `Pedido ${pedido.numero}: ${pedido.status}`, textos[pedido.status]);
  return { ok: true };
};

// Corrige o código de rastreio de um pedido já enviado (ex.: erro de digitação)
export const corrigirRastreio = async (adminId, pedidoId, rastreio) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;
  if (!validarRastreio(rastreio)) {
    return { ok: false, erro: "Informe o código de rastreio: de 8 a 30 letras e números." };
  }

  const codigo = limparRastreio(rastreio);
  const resultado = await alterarPedido(db, pedidoId, (atual) => {
    if (atual.status !== STATUS.enviado) {
      return { erro: "Só dá para corrigir o rastreio de um pedido enviado." };
    }
    return comHistorico({ ...atual, rastreio: codigo }, adminId, `Rastreio corrigido para ${codigo}`);
  });
  if (!resultado.ok) return resultado;

  await avisarCliente(
    db,
    resultado.pedido,
    `Pedido ${resultado.pedido.numero}: novo código de rastreio`,
    `O código de rastreio do pedido ${resultado.pedido.numero} foi corrigido para ${codigo}.`
  );
  return { ok: true };
};

// RN-04: a equipe técnica confere o chassi e registra se a peça serve no veículo.
// confirmada = true  → se houver devolução por incompatibilidade, a loja paga o frete.
// confirmada = false → a compatibilidade não foi confirmada; o cliente é avisado.
export const registrarConferenciaChassi = async (adminId, pedidoId, confirmada, observacao = "") => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const texto = String(observacao).trim();
  if (!confirmada && texto === "") {
    return { ok: false, erro: "Explique na observação por que a compatibilidade não foi confirmada." };
  }

  const resultado = await alterarPedido(db, pedidoId, (atual) => {
    if (!podeConferirChassi(atual)) {
      return { erro: "Este pedido não tem chassi para conferir ou já saiu para entrega." };
    }
    const conferencia = {
      confirmada,
      observacao: texto,
      admin_id: adminId,
      em: new Date().toISOString(),
    };
    const descricao = confirmada ? "Chassi conferido: compatível" : "Chassi conferido: NÃO compatível";
    return comHistorico({ ...atual, conferencia_chassi: conferencia }, adminId, descricao);
  });
  if (!resultado.ok) return resultado;

  // Só avisamos o cliente quando há problema: ele precisa decidir o que fazer
  if (!confirmada) {
    const { pedido } = resultado;
    await avisarCliente(
      db,
      pedido,
      `Pedido ${pedido.numero}: confira a compatibilidade`,
      `Ao conferir o chassi ${pedido.chassi}, nossa equipe não confirmou a compatibilidade das peças: ${texto} Fale com o nosso atendimento antes do envio.`
    );
  }
  return { ok: true };
};

// Cancela pela loja. Devolve as peças ao estoque e, se o pedido já estava pago,
// marca o estorno (devolução do dinheiro; aqui é simulado).
export const cancelarPedidoAdmin = async (adminId, pedidoId, motivo) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const textoMotivo = String(motivo ?? "").trim();
  if (textoMotivo === "") return { ok: false, erro: "Informe o motivo do cancelamento." };

  // Transação com as DUAS tabelas: devolver o estoque e cancelar acontecem juntos
  const transacao = db.transaction(["pecas", "pedidos", "cupons"], "readwrite");
  const tabelaPedidos = transacao.objectStore("pedidos");
  const atual = await tabelaPedidos.get(Number(pedidoId));

  if (!atual || !podeCancelar(atual)) {
    transacao.abort();
    await transacao.done.catch(() => {}); // o abort faz o "done" falhar: é o esperado
    return {
      ok: false,
      erro: atual
        ? `Um pedido "${atual.status}" não pode mais ser cancelado.`
        : "Pedido não encontrado.",
    };
  }

  // Se já tinha sido pago, o dinheiro precisa voltar para o cliente
  const estorno = atual.status !== STATUS.pendente;

  await devolverEstoque(transacao.objectStore("pecas"), atual.itens);
  // RF09: o uso do cupom volta (um vale-presente de uso único pode ser usado de novo)
  await devolverUsoCupom(transacao.objectStore("cupons"), atual);
  const cancelado = comHistorico(
    {
      ...atual,
      status: STATUS.cancelado,
      cancelado_em: new Date().toISOString(),
      cancelado_por: "loja",
      motivo_cancelamento: textoMotivo,
      estorno,
    },
    adminId,
    `Pedido cancelado pela loja: ${textoMotivo}`
  );
  await tabelaPedidos.put(cancelado);
  await transacao.done;

  await avisarCliente(
    db,
    cancelado,
    `Pedido ${cancelado.numero} cancelado`,
    `Seu pedido ${cancelado.numero} foi cancelado pela loja. Motivo: ${textoMotivo} ` +
      (estorno
        ? `O valor de ${formatarPreco(cancelado.total)} será devolvido pela mesma forma de pagamento.`
        : "Nada foi cobrado.")
  );
  return { ok: true };
};
