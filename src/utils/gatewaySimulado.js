// SIMULAÇÃO do gateway de pagamento (a empresa que fala com os bancos e as operadoras).
//
// Numa loja real, o navegador manda os dados do cartão DIRETO para o gateway,
// que devolve um "token" (um apelido do cartão). A loja guarda só o token,
// a bandeira e os 4 últimos números: nunca o número completo nem o CVV (RNF04).
//
// Cartões de teste (como nos ambientes de teste dos gateways de verdade):
//   final 0002 -> recusado pelo banco
//   final 0119 -> falha de comunicação com a operadora
//   qualquer outro número válido -> aprovado
import { somenteDigitos } from "./validacoes";
import { gerarToken } from "./senha";

export const CARTOES_DE_TESTE = [
  { numero: "4111 1111 1111 1111", resultado: "aprovado (Visa)" },
  { numero: "5555 5555 5555 4444", resultado: "aprovado (Mastercard)" },
  { numero: "4000 0000 0000 0002", resultado: "recusado pelo banco" },
  { numero: "4000 0000 0000 0119", resultado: "falha de comunicação" },
];

// Espera de 1 a 2 segundos, como uma resposta de verdade pela internet.
// (RNF06: a autorização precisa sair em até 3 segundos.)
const esperarResposta = () =>
  new Promise((resolver) => setTimeout(resolver, 1000 + Math.random() * 1000));

const codigoAutorizacao = () => gerarToken(3).toUpperCase(); // ex.: "A3F09C"

// ---------- Cofre de tokens (RF10) ----------
// Quando a pessoa salva um cartão, o gateway guarda o cartão NO COFRE DELE e devolve
// um token. Depois, a loja cobra mandando só o token.
// O cofre é do gateway, não da loja: por isso ele NÃO fica no IndexedDB da loja.
// Na simulação, ele fica no localStorage do navegador e guarda só os 4 últimos
// números, que é o que basta para decidir o resultado dos cartões de teste.
const CHAVE_COFRE = "gateway-simulado-cofre";
let cofreNaMemoria = {}; // usado quando não há localStorage (nos testes automáticos)

const lerCofre = () => {
  try {
    const texto = globalThis.localStorage?.getItem(CHAVE_COFRE);
    return texto ? JSON.parse(texto) : cofreNaMemoria;
  } catch {
    return cofreNaMemoria;
  }
};

const gravarCofre = (cofre) => {
  cofreNaMemoria = cofre;
  try {
    globalThis.localStorage?.setItem(CHAVE_COFRE, JSON.stringify(cofre));
  } catch {
    // sem localStorage: fica só na memória
  }
};

const guardarNoCofre = (numero) => {
  const token = `tok_${gerarToken(12)}`;
  gravarCofre({ ...lerCofre(), [token]: { final: somenteDigitos(numero).slice(-4) } });
  return token;
};

// O banco decide pelos 4 últimos números (cartões de teste lá em cima)
const respostaDoBanco = (final, token) => {
  if (final === "0119") throw new Error("Tempo esgotado na comunicação com a operadora.");
  if (final === "0002") return { aprovado: false, motivo: "O banco emissor recusou o pagamento." };
  return { aprovado: true, token, autorizacao: codigoAutorizacao() };
};

// Devolve { aprovado: true, token, autorizacao } ou { aprovado: false, motivo }.
// LANÇA um erro quando a comunicação falha (a loja não sabe se foi aprovado ou não).
// guardar = true: o cartão vai para o cofre e o token pode ser usado de novo (RF10).
export const autorizarCartao = async ({ numero, guardar = false }) => {
  await esperarResposta();
  const final = somenteDigitos(numero).slice(-4);
  const token = guardar && !["0119", "0002"].includes(final) ? guardarNoCofre(numero) : `tok_${gerarToken(12)}`;
  return respostaDoBanco(final, token);
};

// Salva o cartão no cofre SEM cobrar nada (tela "Meus cartões").
// Devolve { token }. LANÇA um erro quando a comunicação falha.
export const tokenizarCartao = async ({ numero }) => {
  await esperarResposta();
  if (somenteDigitos(numero).endsWith("0119")) {
    throw new Error("Tempo esgotado na comunicação com o gateway.");
  }
  return { token: guardarNoCofre(numero) };
};

// Cobra um cartão salvo usando só o token (o CVV é conferido e esquecido na hora)
export const autorizarToken = async ({ token }) => {
  await esperarResposta();
  const cartao = lerCofre()[token];
  if (!cartao) {
    return { aprovado: false, motivo: "O gateway não reconhece mais este cartão. Cadastre-o de novo." };
  }
  return respostaDoBanco(cartao.final, token);
};

// Tira o cartão do cofre (quando a pessoa remove o cartão da conta)
export const apagarToken = (token) => {
  const cofre = { ...lerCofre() };
  delete cofre[token];
  gravarCofre(cofre);
};

export const CARTEIRAS = ["Google Pay", "Apple Pay", "Mercado Pago", "PicPay"];

// Na vida real, abre a janela da carteira para a pessoa confirmar no celular
export const autorizarCarteira = async () => {
  await esperarResposta();
  return { aprovado: true, autorizacao: codigoAutorizacao() };
};

// Código "copia e cola" do Pix (de mentira: não paga nada em banco nenhum)
export const gerarCodigoPix = (valor) =>
  `00020126580014BR.GOV.BCB.PIX0136SIMULACAO-BRPECAS-${gerarToken(4).toUpperCase()}` +
  `5204000053039865406${valor.toFixed(2)}5802BR5909BR PECAS6009SAO PAULO6304${gerarToken(2).toUpperCase()}`;

// Linha digitável do boleto: 47 números (também de mentira)
export const gerarLinhaBoleto = () => {
  const numeros = Array.from(crypto.getRandomValues(new Uint8Array(47)), (b) => b % 10).join("");
  return numeros.replace(
    /^(\d{5})(\d{5})(\d{5})(\d{6})(\d{5})(\d{6})(\d)(\d{14})$/,
    "$1.$2 $3.$4 $5.$6 $7 $8"
  );
};
