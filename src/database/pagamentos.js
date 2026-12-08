// database/pagamentos.js
// Pagamento do pedido (RF08): cartão (novo ou salvo, RF10), Pix, boleto e carteira digital.
//
// Como nos outros arquivos de database: num sistema real isto roda no servidor,
// e a confirmação do Pix e do boleto chega do gateway sozinha (por "webhook").
import { conectarDB } from "./db";
import { enviarEmail } from "./emails";
import { devolverUsoCupom } from "./cupons";
import { buscarCartaoSalvo, guardarCartaoDoPagamento } from "./cartoes";
import { STATUS_INICIAL } from "./pedidos";
import { formatarPreco } from "../utils/formatarPreco";
import { somenteDigitos } from "../utils/validacoes";
import {
  detectarBandeira,
  opcoesParcelas,
  validarApelido,
  validarCVV,
  validarDadosCartao,
  validarValidade,
} from "../utils/cartao";
import {
  CARTEIRAS,
  apagarToken,
  autorizarCartao,
  autorizarCarteira,
  autorizarToken,
  gerarCodigoPix,
  gerarLinhaBoleto,
} from "../utils/gatewaySimulado";

// Situações do pedido. As três do meio são mudadas pelo administrador (RF13).
export const STATUS = {
  pendente: STATUS_INICIAL, // "Pendente de pagamento"
  pago: "Pago",
  separacao: "Em separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

// Devolve ao estoque as peças de um pedido cancelado.
// Recebe a tabela de peças de uma transação que já está aberta, para que
// devolver o estoque e cancelar o pedido aconteçam juntos (ou nenhum dos dois).
// Usado no cancelamento pelo cliente (aqui) e pelo administrador (gestaoPedidos.js).
export const devolverEstoque = async (tabelaPecas, itens) => {
  for (const item of itens) {
    const peca = await tabelaPecas.get(item.peca_id);
    // Peça inativa (RF12) também recebe o estoque de volta: ela pode ser reativada
    if (peca) await tabelaPecas.put({ ...peca, estoque: peca.estoque + item.quantidade });
  }
};

const TRINTA_MINUTOS = 30 * 60 * 1000;
const TRES_DIAS = 3 * 24 * 60 * 60 * 1000;

// ---------- Funções de apoio ----------

// Busca o pedido conferindo o dono e se ele ainda está esperando pagamento
const buscarPedidoPendente = async (db, pedidoId, usuarioId) => {
  const pedido = await db.get("pedidos", Number(pedidoId));
  if (!pedido || pedido.usuario_id !== usuarioId) {
    return { erro: "Pedido não encontrado." };
  }
  if (pedido.status !== STATUS.pendente) {
    return { erro: `Este pedido não está mais aguardando pagamento (situação: ${pedido.status}).` };
  }
  return { pedido };
};

// Muda o pedido SÓ SE ele ainda estiver pendente, lendo de novo dentro de uma transação.
// Por quê? O cartão espera 1 a 2 segundos pela operadora. Nesse meio-tempo o pedido pode
// ter sido cancelado (em outra aba, por exemplo). Se gravássemos a cópia lida ANTES da
// espera, desfaríamos o cancelamento. Devolve o pedido novo, ou null se não estava pendente.
const atualizarSePendente = async (db, pedidoId, mudar) => {
  const transacao = db.transaction("pedidos", "readwrite");
  const atual = await transacao.store.get(Number(pedidoId));
  if (!atual || atual.status !== STATUS.pendente) {
    await transacao.done;
    return null;
  }
  const novo = mudar(atual);
  await transacao.store.put(novo);
  await transacao.done;
  return novo;
};

const ERRO_MUDOU = {
  ok: false,
  erro: "A situação do pedido mudou enquanto o pagamento era processado. Nada foi cobrado.",
};

// Marca como pago e manda o e-mail de confirmação (RF08). Devolve null se não estava pendente.
// (Num sistema real, nesse caso a loja também cancelaria a autorização no gateway.)
const confirmarPagamento = async (db, pedido, pagamento) => {
  const pago = await atualizarSePendente(db, pedido.id, (atual) => ({
    ...atual,
    status: STATUS.pago,
    pagamento: { ...pagamento, pago_em: new Date().toISOString() },
  }));
  if (!pago) return null;

  const usuario = await db.get("usuarios", pedido.usuario_id);
  await enviarEmail({
    para: usuario.email,
    assunto: `Pagamento aprovado: pedido ${pedido.numero}`,
    texto: `Olá, ${usuario.nome}! O pagamento de ${formatarPreco(pedido.total)} foi aprovado. Agora vamos separar as suas peças.`,
    link: `/pedidos/${pedido.id}`,
    textoLink: "Ver o pedido",
  });
  return pago;
};

// Guarda a tentativa que não deu certo (sem nenhum dado do cartão), para consulta da loja
const registrarTentativa = async (db, pedido, metodo, resultado) => {
  await atualizarSePendente(db, pedido.id, (atual) => ({
    ...atual,
    tentativas_pagamento: [
      ...(atual.tentativas_pagamento ?? []),
      { metodo, resultado, em: new Date().toISOString() },
    ],
  }));
};

// ---------- Cartão de crédito ----------

// dados de um cartão digitado agora: { numero, nome, validade, cvv, parcelas, salvar, apelido }
// dados de um cartão salvo (RF10):   { cartaoId, cvv, parcelas }
export const pagarComCartao = async (pedidoId, usuarioId, dados) => {
  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  // Confere de novo aqui (a tela já conferiu, mas não confiamos só na tela)
  const parcelas = opcoesParcelas(pedido.total).find((opcao) => opcao.vezes === Number(dados.parcelas));
  const ERRO_DADOS = { ok: false, erro: "Confira os dados do cartão." };
  if (!parcelas) return ERRO_DADOS;

  // Qual é o cartão: um salvo na conta ou um digitado agora?
  let cartao; // { bandeira, final, token (só o salvo tem) }
  if (dados.cartaoId) {
    cartao = await buscarCartaoSalvo(db, usuarioId, dados.cartaoId);
    if (!cartao) return { ok: false, erro: "Cartão salvo não encontrado. Escolha outro cartão." };
    if (!validarValidade(cartao.validade)) {
      return { ok: false, erro: "Este cartão está vencido. Atualize a validade em Meus cartões ou use outro." };
    }
    if (!validarCVV(dados.cvv, cartao.bandeira)) return ERRO_DADOS;
  } else {
    if (Object.keys(validarDadosCartao(dados)).length > 0) return ERRO_DADOS;
    if (dados.salvar && validarApelido(dados.apelido)) return { ok: false, erro: validarApelido(dados.apelido) };
    cartao = { bandeira: detectarBandeira(dados.numero), final: somenteDigitos(dados.numero).slice(-4) };
  }

  let resposta;
  try {
    // Cartão salvo: o gateway recebe só o token. O CVV é conferido e esquecido (RNF04).
    resposta = dados.cartaoId
      ? await autorizarToken({ token: cartao.token, valor: pedido.total })
      : await autorizarCartao({ numero: dados.numero, valor: pedido.total, guardar: Boolean(dados.salvar) });
  } catch (falha) {
    // RNF08: a comunicação falhou. O pedido continua "Pendente de pagamento"
    // e a tela mantém os dados preenchidos para tentar de novo.
    console.warn(falha);
    await registrarTentativa(db, pedido, "cartao", "falha de comunicação");
    return {
      ok: false,
      falhaComunicacao: true,
      erro: "Não conseguimos falar com a operadora do cartão. Nada foi cobrado. Tente de novo em instantes.",
    };
  }

  if (!resposta.aprovado) {
    await registrarTentativa(db, pedido, "cartao", "recusado");
    return { ok: false, erro: `${resposta.motivo} Tente outro cartão ou outra forma de pagamento.` };
  }

  // RNF04: só o token, a bandeira e os 4 últimos números. Nunca o número completo nem o CVV.
  const pago = await confirmarPagamento(db, pedido, {
    metodo: "cartao",
    bandeira: cartao.bandeira,
    final: cartao.final,
    token: resposta.token,
    cartao_salvo: Boolean(dados.cartaoId),
    parcelas: parcelas.vezes,
    valor_parcela: parcelas.valor,
    autorizacao: resposta.autorizacao,
  });
  const vaiSalvar = dados.salvar && !dados.cartaoId;
  if (!pago) {
    if (vaiSalvar) apagarToken(resposta.token); // o pagamento não valeu: não fica nada no cofre
    return ERRO_MUDOU;
  }

  // RF10: salva o cartão só DEPOIS do pagamento aprovado.
  // Se não der (cartão repetido ou limite), o pagamento continua valendo.
  if (vaiSalvar) {
    const salvo = await guardarCartaoDoPagamento(db, usuarioId, { ...dados, token: resposta.token });
    if (!salvo.ok) console.warn("Cartão não salvo:", salvo.erro);
  }
  return { ok: true };
};

// ---------- Carteira digital ----------

export const pagarComCarteira = async (pedidoId, usuarioId, carteira) => {
  if (!CARTEIRAS.includes(carteira)) return { ok: false, erro: "Escolha uma carteira digital." };

  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  const resposta = await autorizarCarteira();
  const pago = await confirmarPagamento(db, pedido, {
    metodo: "carteira",
    carteira,
    autorizacao: resposta.autorizacao,
  });
  return pago ? { ok: true } : ERRO_MUDOU;
};

// ---------- Pix e boleto: geram o código; o pedido fica pendente até o pagamento ----------

export const gerarPix = async (pedidoId, usuarioId) => {
  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  const pagamento = {
    metodo: "pix",
    codigo: gerarCodigoPix(pedido.total),
    expira_em: Date.now() + TRINTA_MINUTOS,
  };
  const salvo = await atualizarSePendente(db, pedido.id, (atual) => ({ ...atual, pagamento }));
  return salvo ? { ok: true } : ERRO_MUDOU;
};

export const gerarBoleto = async (pedidoId, usuarioId) => {
  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  const pagamento = {
    metodo: "boleto",
    linha_digitavel: gerarLinhaBoleto(),
    vencimento: Date.now() + TRES_DIAS,
  };
  const salvo = await atualizarSePendente(db, pedido.id, (atual) => ({ ...atual, pagamento }));
  return salvo ? { ok: true } : ERRO_MUDOU;
};

// SIMULAÇÃO: faz de conta que o banco avisou que o Pix ou o boleto foi pago
export const simularPagamentoRecebido = async (pedidoId, usuarioId) => {
  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  const { metodo } = pedido.pagamento ?? {};
  if (metodo !== "pix" && metodo !== "boleto") {
    return { ok: false, erro: "Gere o Pix ou o boleto antes." };
  }
  if (metodo === "pix" && Date.now() > pedido.pagamento.expira_em) {
    return { ok: false, erro: "Este código Pix expirou. Gere um novo." };
  }

  const pago = await confirmarPagamento(db, pedido, pedido.pagamento);
  return pago ? { ok: true } : ERRO_MUDOU;
};

// ---------- Cancelar (só enquanto não foi pago) ----------

// Devolve as peças ao estoque e muda a situação para "Cancelado".
// Tudo numa transação: ou faz as duas coisas, ou nenhuma.
export const cancelarPedido = async (pedidoId, usuarioId) => {
  const db = await conectarDB();
  const { pedido, erro } = await buscarPedidoPendente(db, pedidoId, usuarioId);
  if (erro) return { ok: false, erro };

  const transacao = db.transaction(["pecas", "pedidos", "cupons"], "readwrite");
  const tabelaPedidos = transacao.objectStore("pedidos");

  // Confere de novo DENTRO da transação: se foi pago neste meio-tempo, não cancela
  const atual = await tabelaPedidos.get(pedido.id);
  if (atual.status !== STATUS.pendente) {
    transacao.abort();
    await transacao.done.catch(() => {});
    return { ok: false, erro: `Este pedido não pode mais ser cancelado (situação: ${atual.status}).` };
  }

  await devolverEstoque(transacao.objectStore("pecas"), atual.itens);
  // RF09: o uso do cupom volta (um vale-presente de uso único pode ser usado de novo)
  await devolverUsoCupom(transacao.objectStore("cupons"), atual);
  await tabelaPedidos.put({
    ...atual,
    status: STATUS.cancelado,
    cancelado_em: new Date().toISOString(),
    cancelado_por: "cliente", // o admin também pode cancelar (RF13)
  });
  await transacao.done;

  const usuario = await db.get("usuarios", pedido.usuario_id);
  await enviarEmail({
    para: usuario.email,
    assunto: `Pedido ${pedido.numero} cancelado`,
    texto: `Olá, ${usuario.nome}! Seu pedido foi cancelado a seu pedido. Nada foi cobrado.`,
    link: `/pedidos/${pedido.id}`,
    textoLink: "Ver o pedido",
  });
  return { ok: true };
};
