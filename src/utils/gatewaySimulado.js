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

// Devolve { aprovado: true, token, autorizacao } ou { aprovado: false, motivo }.
// LANÇA um erro quando a comunicação falha (a loja não sabe se foi aprovado ou não).
export const autorizarCartao = async ({ numero }) => {
  await esperarResposta();
  const digitos = somenteDigitos(numero);

  if (digitos.endsWith("0119")) {
    throw new Error("Tempo esgotado na comunicação com a operadora.");
  }
  if (digitos.endsWith("0002")) {
    return { aprovado: false, motivo: "O banco emissor recusou o pagamento." };
  }
  return { aprovado: true, token: `tok_${gerarToken(12)}`, autorizacao: codigoAutorizacao() };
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
