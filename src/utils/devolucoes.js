// Regras de devolução e garantia (RF15, RN-04 e RN-06).
// Funções "puras": a tela usa para mostrar o que o cliente pode pedir,
// e o banco usa de novo para conferir antes de gravar.
import { STATUS } from "./statusPedido";

export const PRAZO_ARREPENDIMENTO_DIAS = 7; // CDC, art. 49 (compra fora da loja física)
// Incompatibilidade: a peça não serve no veículo. O requisito não define prazo; usamos
// 90 dias, o prazo do CDC (art. 26) para reclamar de problema aparente em produto durável.
export const PRAZO_INCOMPATIBILIDADE_DIAS = 90;

export const MOTIVOS = {
  arrependimento: "Arrependimento (desisti da compra)",
  incompatibilidade: "Incompatibilidade (a peça não serve no meu veículo)",
  defeito: "Defeito (garantia)",
};

// Andamento da solicitação, na ordem em que acontece
export const STATUS_SOLICITACAO = {
  analise: "Em análise",
  aprovada: "Aprovada",
  recusada: "Recusada",
  concluida: "Concluída",
};

// Cor do selo de cada situação (classe CSS "selo--{tipo}", as mesmas dos pedidos)
export const tipoDaSolicitacao = (status) =>
  ({
    [STATUS_SOLICITACAO.analise]: "pendente",
    [STATUS_SOLICITACAO.aprovada]: "andamento",
    [STATUS_SOLICITACAO.recusada]: "cancelado",
    [STATUS_SOLICITACAO.concluida]: "sucesso",
  })[status];

// Arquivos aceitos como nota fiscal e comprovante de instalação (RN-06)
export const TAMANHO_MAXIMO_ANEXO = 3 * 1024 * 1024; // 3 MB
export const tipoDeAnexoValido = (tipo) =>
  String(tipo).startsWith("image/") || tipo === "application/pdf";

const UM_DIA = 24 * 60 * 60 * 1000;

// Quando o pedido foi entregue. Pedidos entregues antes do RF15 não têm "entregue_em":
// aí usamos o registro "Entregue" do histórico da loja (RF13).
export const dataEntrega = (pedido) => {
  if (pedido.entregue_em) return new Date(pedido.entregue_em);
  const registro = (pedido.historico ?? []).find((item) =>
    item.descricao.includes(`"${STATUS.entregue}"`)
  );
  return registro ? new Date(registro.em) : null;
};

const somarDias = (data, dias) => new Date(data.getTime() + dias * UM_DIA);

// setMonth já ajusta a virada do ano (dezembro + 2 meses = fevereiro do ano seguinte)
const somarMeses = (data, meses) => {
  const nova = new Date(data);
  nova.setMonth(nova.getMonth() + meses);
  return nova;
};

// Até quando cada item está na garantia do fabricante (RN-06: de 3 a 12 meses)
export const fimDaGarantia = (pedido, item) => {
  const entrega = dataEntrega(pedido);
  return entrega && item.garantia_meses ? somarMeses(entrega, item.garantia_meses) : null;
};

// Tem uma solicitação em andamento? (Então não dá para abrir outra no mesmo pedido)
export const temSolicitacaoAberta = (pedido) =>
  (pedido.solicitacoes ?? []).some(
    (s) => s.status === STATUS_SOLICITACAO.analise || s.status === STATUS_SOLICITACAO.aprovada
  );

// Para cada motivo: dá para pedir? Até quando? Se não dá, por quê?
// Devolve { arrependimento: { ok, ate, motivo }, incompatibilidade: {...}, defeito: {...} }.
export const motivosDisponiveis = (pedido, agora = new Date()) => {
  const entrega = dataEntrega(pedido);
  if (pedido.status !== STATUS.entregue || !entrega) {
    const fechado = { ok: false, ate: null, motivo: "Disponível depois que o pedido for entregue." };
    return { arrependimento: fechado, incompatibilidade: fechado, defeito: fechado };
  }

  const prazo = (ate) =>
    agora <= ate ? { ok: true, ate, motivo: "" } : { ok: false, ate, motivo: "O prazo acabou." };

  // Garantia: vale até o fim da garantia do item com o MAIOR prazo
  const fins = pedido.itens.map((item) => fimDaGarantia(pedido, item)).filter(Boolean);
  const ultimaGarantia = fins.length > 0 ? new Date(Math.max(...fins)) : null;

  return {
    arrependimento: prazo(somarDias(entrega, PRAZO_ARREPENDIMENTO_DIAS)),
    incompatibilidade: prazo(somarDias(entrega, PRAZO_INCOMPATIBILIDADE_DIAS)),
    defeito: ultimaGarantia
      ? prazo(ultimaGarantia)
      : { ok: false, ate: null, motivo: "Estas peças não têm garantia cadastrada." },
  };
};

// RN-04 e CDC: quem deveria pagar o frete da devolução. O admin vê a sugestão e decide.
export const freteSugerido = (motivo, pedido) => {
  if (motivo === "arrependimento") {
    return { quem: "loja", porque: "No arrependimento (CDC, art. 49), a devolução não tem custo para o cliente." };
  }
  if (motivo === "defeito") {
    return { quem: "loja", porque: "Peça com defeito na garantia: o custo é da loja e do fabricante." };
  }
  // Incompatibilidade: RN-04
  if (pedido.chassi && pedido.conferencia_chassi?.confirmada) {
    return {
      quem: "loja",
      porque: "RN-04: o cliente informou o chassi e a equipe confirmou a compatibilidade.",
    };
  }
  return {
    quem: "cliente",
    porque: pedido.chassi
      ? "RN-04: a compatibilidade com o chassi informado não foi confirmada pela equipe."
      : "RN-04: o cliente não informou o chassi na compra.",
  };
};

// Confere uma solicitação nova. "dados": { motivo, itens: [peca_id], descricao, anexos }.
// Devolve { campo: "mensagem" } (vazio = tudo certo).
export const validarSolicitacao = (dados, pedido, agora = new Date()) => {
  const erros = {};

  if (temSolicitacaoAberta(pedido)) {
    erros.geral = "Já existe uma solicitação em andamento para este pedido.";
    return erros;
  }

  const disponivel = motivosDisponiveis(pedido, agora)[dados.motivo];
  if (!disponivel) {
    erros.motivo = "Escolha o motivo.";
  } else if (!disponivel.ok) {
    erros.motivo = disponivel.motivo;
  }

  const itensDoPedido = (dados.itens ?? [])
    .map((id) => pedido.itens.find((item) => item.peca_id === id))
    .filter(Boolean);
  if (itensDoPedido.length === 0) {
    erros.itens = "Marque pelo menos uma peça.";
  } else if (dados.motivo === "defeito") {
    // Na garantia, cada peça marcada precisa estar dentro do prazo DELA
    const fora = itensDoPedido.filter((item) => {
      const fim = fimDaGarantia(pedido, item);
      return !fim || agora > fim;
    });
    if (fora.length > 0) {
      erros.itens = `Fora da garantia: ${fora.map((item) => item.nome).join(", ")}.`;
    }
  }

  // Arrependimento não precisa explicar; nos outros, a equipe precisa entender o problema
  if (dados.motivo !== "arrependimento" && String(dados.descricao ?? "").trim().length < 10) {
    erros.descricao = "Descreva o problema (pelo menos 10 letras).";
  }

  // RN-06: garantia só com nota fiscal E comprovante da instalação por profissional
  if (dados.motivo === "defeito") {
    if (!dados.anexos?.nota_fiscal) erros.nota_fiscal = "Anexe a nota fiscal de compra.";
    if (!dados.anexos?.comprovante_instalacao) {
      erros.comprovante_instalacao = "Anexe o comprovante da instalação feita por profissional.";
    }
  }

  return erros;
};
