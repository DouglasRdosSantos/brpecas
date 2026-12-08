// Regras do cartão de crédito (RF08). Funções "puras", sem React.
import { somenteDigitos } from "./validacoes";
import { arredondar } from "./numeros";

// ---------- Número do cartão: algoritmo de Luhn ----------
// O último número do cartão é um dígito verificador (parecido com o do CPF).
// Da direita para a esquerda, dobra um número sim, outro não; se o dobro passar
// de 9, tira 9. A soma de tudo tem que terminar em 0.
export const validarNumeroCartao = (numero) => {
  const digitos = somenteDigitos(numero);
  if (digitos.length < 13 || digitos.length > 19) return false;

  let soma = 0;
  for (let i = 0; i < digitos.length; i++) {
    let valor = Number(digitos[digitos.length - 1 - i]);
    if (i % 2 === 1) {
      valor *= 2;
      if (valor > 9) valor -= 9;
    }
    soma += valor;
  }
  return soma % 10 === 0;
};

// ---------- Bandeira, pelos primeiros números ----------
// A ordem importa: Elo e Hipercard começam com números que também são de outras bandeiras.
const BANDEIRAS = [
  { nome: "Elo", inicio: /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/ },
  { nome: "Hipercard", inicio: /^(606282|3841)/ },
  { nome: "Amex", inicio: /^3[47]/ },
  { nome: "Visa", inicio: /^4/ },
  { nome: "Mastercard", inicio: /^(5[1-5]|2[2-7])/ },
];

export const detectarBandeira = (numero) => {
  const digitos = somenteDigitos(numero);
  return BANDEIRAS.find((bandeira) => bandeira.inicio.test(digitos))?.nome ?? null;
};

// Mostra o número em grupos de 4: "4111111111111111" vira "4111 1111 1111 1111"
export const formatarNumeroCartao = (numero) =>
  somenteDigitos(numero)
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

// ---------- Validade (MM/AA) ----------
// O cartão vale até o ÚLTIMO dia do mês impresso.
export const validarValidade = (validade, hoje = new Date()) => {
  const resultado = /^(\d{2})\/?(\d{2})$/.exec(String(validade).trim());
  if (!resultado) return false;

  const mes = Number(resultado[1]);
  const ano = 2000 + Number(resultado[2]);
  if (mes < 1 || mes > 12) return false;

  // new Date(ano, mes, 1) é o dia 1 do mês SEGUINTE (o mês do JavaScript começa em 0)
  const fimDaValidade = new Date(ano, mes, 1);
  const limite = new Date(hoje.getFullYear() + 20, hoje.getMonth()); // ninguém emite cartão para 20 anos
  return fimDaValidade > hoje && fimDaValidade < limite;
};

// "1229" vira "12/29" enquanto a pessoa digita
export const formatarValidade = (texto) => {
  const digitos = somenteDigitos(texto).slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
};

// ---------- CVV ----------
// Amex usa 4 números (na frente do cartão); as outras bandeiras, 3 (no verso).
export const tamanhoCVV = (bandeira) => (bandeira === "Amex" ? 4 : 3);

export const validarCVV = (cvv, bandeira) =>
  new RegExp(`^\\d{${tamanhoCVV(bandeira)}}$`).test(String(cvv));

// ---------- Parcelas ----------
// Até 6x sem juros, com parcela mínima de R$ 30,00.
const MAX_PARCELAS = 6;
const PARCELA_MINIMA = 30;

export const opcoesParcelas = (total) => {
  const maximo = Math.max(1, Math.min(MAX_PARCELAS, Math.floor(total / PARCELA_MINIMA)));
  return Array.from({ length: maximo }, (_, i) => ({
    vezes: i + 1,
    valor: arredondar(total / (i + 1)),
  }));
};

// ---------- Dados de um cartão novo ----------
// Confere número, nome, validade e CVV. Devolve um objeto com os erros por campo
// (vazio = tudo certo). Usado na tela (FormCartao, Meus cartões) e no banco.
export const validarDadosCartao = ({ numero, nome, validade, cvv }) => {
  const erros = {};
  const bandeira = detectarBandeira(numero);
  if (!validarNumeroCartao(numero) || !bandeira) erros.numero = "Número de cartão inválido.";
  if (String(nome ?? "").trim().length < 3) erros.nome = "Informe o nome como está no cartão.";
  if (!validarValidade(validade)) erros.validade = "Validade inválida ou vencida (use MM/AA).";
  if (!validarCVV(cvv, bandeira)) erros.cvv = `O código de segurança tem ${tamanhoCVV(bandeira)} números.`;
  return erros;
};

// ---------- Cartões salvos (RF10) ----------
// O cartão salvo guarda só: id, token do gateway, apelido, bandeira, final (4 números)
// e validade. NUNCA o número completo nem o CVV (RNF04).
export const APELIDO_MAXIMO = 30;
export const MAX_CARTOES = 5; // cartões salvos por conta

// Sem apelido, usamos "Visa final 1111"
export const apelidoPadrao = (bandeira, final) => `${bandeira} final ${final}`;

export const validarApelido = (apelido) => {
  const texto = String(apelido ?? "").trim();
  if (texto.length > APELIDO_MAXIMO) return `O apelido pode ter até ${APELIDO_MAXIMO} letras.`;
  return "";
};

// O cartão salvo está vencido? (validade "MM/AA")
export const cartaoVencido = (cartao, hoje = new Date()) => !validarValidade(cartao.validade, hoje);