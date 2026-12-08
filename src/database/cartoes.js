// database/cartoes.js
// Cartões salvos do cliente (RF10).
//
// Cada cartão fica dentro do registro do usuário (como os endereços), numa lista "cartoes":
//   { id, token, apelido, bandeira, final, validade, criado_em }
// RNF04: a loja guarda só o TOKEN do gateway. Nunca o número completo nem o CVV.
// Como nos outros arquivos de database: num sistema real isto roda no servidor.
import { conectarDB } from "./db";
import { somenteDigitos } from "../utils/validacoes";
import {
  MAX_CARTOES,
  apelidoPadrao,
  detectarBandeira,
  validarApelido,
  validarDadosCartao,
  validarValidade,
} from "../utils/cartao";
import { apagarToken, tokenizarCartao } from "../utils/gatewaySimulado";

// ---------- Funções de apoio ----------

// Muda a lista de cartões lendo o usuário DE NOVO dentro de uma transação.
// Por quê? O registro do usuário também guarda carrinho, endereços e foto. Se
// gravássemos uma cópia antiga, poderíamos apagar uma mudança feita nesse meio-tempo.
// mudar(cartoes) devolve { cartoes, cartao } ou { erro }.
const mudarCartoes = async (db, usuarioId, mudar) => {
  const transacao = db.transaction("usuarios", "readwrite");
  const usuario = await transacao.store.get(usuarioId);
  if (!usuario) {
    await transacao.done;
    return { ok: false, erro: "Conta não encontrada. Entre de novo." };
  }

  const resultado = mudar(usuario.cartoes ?? []);
  if (resultado.erro) {
    await transacao.done;
    return { ok: false, erro: resultado.erro };
  }

  await transacao.store.put({ ...usuario, cartoes: resultado.cartoes });
  await transacao.done;
  return { ok: true, cartao: resultado.cartao };
};

// A tela não precisa do token: ele só sai daqui para o gateway
const semToken = (cartao) => {
  const copia = { ...cartao };
  delete copia.token;
  return copia;
};

// Confere limite e repetição. Devolve o texto do erro ou "".
const conferirLista = (cartoes, bandeira, final, validade) => {
  if (cartoes.length >= MAX_CARTOES) {
    return `Você já tem ${MAX_CARTOES} cartões salvos. Remova um para salvar outro.`;
  }
  const repetido = cartoes.some(
    (c) => c.bandeira === bandeira && c.final === final && c.validade === validade
  );
  return repetido ? "Este cartão já está salvo na sua conta." : "";
};

// Põe um cartão novo na lista (o token já veio do gateway)
const incluirCartao = async (db, usuarioId, { token, numero, validade, apelido }) => {
  const bandeira = detectarBandeira(numero);
  const final = somenteDigitos(numero).slice(-4);
  const novo = {
    id: crypto.randomUUID(),
    token,
    apelido: String(apelido ?? "").trim() || apelidoPadrao(bandeira, final),
    bandeira,
    final,
    validade,
    criado_em: new Date().toISOString(),
  };

  const resultado = await mudarCartoes(db, usuarioId, (cartoes) => {
    const erro = conferirLista(cartoes, bandeira, final, validade);
    return erro ? { erro } : { cartoes: [...cartoes, novo], cartao: novo };
  });
  // Não entrou na lista: tira o cartão do cofre do gateway também
  if (!resultado.ok) apagarToken(token);
  return resultado.ok ? { ok: true, cartao: semToken(novo) } : resultado;
};

// ---------- Para a tela "Meus cartões" ----------

export const listarCartoes = async (usuarioId) => {
  const db = await conectarDB();
  const usuario = await db.get("usuarios", usuarioId);
  return (usuario?.cartoes ?? []).map(semToken);
};

// Cadastra um cartão sem comprar nada.
// dados: { numero, nome, validade, cvv, apelido }. O CVV só é conferido; não é guardado.
export const cadastrarCartao = async (usuarioId, dados) => {
  const erros = validarDadosCartao(dados);
  const erroApelido = validarApelido(dados.apelido);
  if (Object.keys(erros).length > 0 || erroApelido) {
    return { ok: false, erro: erroApelido || "Confira os dados do cartão." };
  }

  const db = await conectarDB();
  const usuario = await db.get("usuarios", usuarioId);
  if (!usuario) return { ok: false, erro: "Conta não encontrada. Entre de novo." };

  // Confere ANTES de falar com o gateway, para não criar token à toa
  const erroLista = conferirLista(
    usuario.cartoes ?? [],
    detectarBandeira(dados.numero),
    somenteDigitos(dados.numero).slice(-4),
    dados.validade
  );
  if (erroLista) return { ok: false, erro: erroLista };

  let token;
  try {
    ({ token } = await tokenizarCartao({ numero: dados.numero }));
  } catch (falha) {
    console.warn(falha);
    return { ok: false, erro: "Não conseguimos falar com o gateway. O cartão não foi salvo. Tente de novo." };
  }

  return incluirCartao(db, usuarioId, { ...dados, token });
};

// Muda o apelido e a validade (os únicos dados que o RF10 deixa editar)
export const alterarCartao = async (usuarioId, cartaoId, { apelido, validade }) => {
  const erroApelido = validarApelido(apelido);
  if (erroApelido) return { ok: false, erro: erroApelido };
  if (!validarValidade(validade)) return { ok: false, erro: "Validade inválida ou vencida (use MM/AA)." };

  const db = await conectarDB();
  const resultado = await mudarCartoes(db, usuarioId, (cartoes) => {
    const atual = cartoes.find((c) => c.id === cartaoId);
    if (!atual) return { erro: "Cartão não encontrado." };

    const novo = {
      ...atual,
      apelido: String(apelido).trim() || apelidoPadrao(atual.bandeira, atual.final),
      validade,
    };
    return { cartoes: cartoes.map((c) => (c.id === cartaoId ? novo : c)), cartao: novo };
  });
  return resultado.ok ? { ok: true, cartao: semToken(resultado.cartao) } : resultado;
};

// Remove da conta e do cofre do gateway (a tela pede a confirmação antes)
export const removerCartao = async (usuarioId, cartaoId) => {
  const db = await conectarDB();
  const resultado = await mudarCartoes(db, usuarioId, (cartoes) => {
    const atual = cartoes.find((c) => c.id === cartaoId);
    if (!atual) return { erro: "Este cartão já não estava salvo." };
    return { cartoes: cartoes.filter((c) => c.id !== cartaoId), cartao: atual };
  });
  if (resultado.ok) apagarToken(resultado.cartao.token);
  return resultado.ok ? { ok: true } : resultado;
};

// ---------- Para o pagamento (database/pagamentos.js) ----------

// Busca o cartão COM o token, conferindo que é do usuário
export const buscarCartaoSalvo = async (db, usuarioId, cartaoId) => {
  const usuario = await db.get("usuarios", usuarioId);
  return (usuario?.cartoes ?? []).find((c) => c.id === cartaoId) ?? null;
};

// Guarda o cartão usado num pagamento aprovado (caixa "Salvar este cartão")
export const guardarCartaoDoPagamento = async (db, usuarioId, dados) =>
  incluirCartao(db, usuarioId, dados);
