// Regras de cupons de desconto e vales-presente (RF09 e RF14).
// Funções "puras": usadas pela tela (para mostrar o desconto na hora)
// e pelo banco (que confere tudo de novo ao gravar o pedido).
import { formatarPreco } from "./formatarPreco";

export const CATEGORIAS_CUPOM = {
  cupom: "Cupom de desconto",
  vale: "Vale-presente",
};

export const TIPOS_DESCONTO = {
  percentual: "Percentual (%)",
  fixo: "Valor fixo (R$)",
};

const arredondar = (valor) => Math.round(valor * 100) / 100;

// "  bemvindo 10 " vira "BEMVINDO10": o cliente não precisa digitar igualzinho
export const limparCodigo = (codigo) => String(codigo ?? "").toUpperCase().replace(/\s/g, "");

// Código: 4 a 20 letras, números ou hífen (ex.: BEMVINDO10, VALE-100)
export const validarFormatoCodigo = (codigo) => /^[A-Z0-9-]{4,20}$/.test(limparCodigo(codigo));

// Data no formato do <input type="date">: "2026-12-07".
// Usamos a data LOCAL (do Brasil), e não toISOString(), que usa o horário de Londres
// e às 22h já estaria no "dia seguinte".
export const paraTextoData = (data) => {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
};

export const dataDeHoje = () => paraTextoData(new Date());

// "2026-12-31" vira "31/12/2026"
export const formatarData = (data) => data.split("-").reverse().join("/");

// RF09: por que o código foi recusado? Devolve "" quando o código pode ser usado.
// Datas no formato "AAAA-MM-DD" podem ser comparadas como texto: "2026-01-05" < "2026-12-01".
// A validade vale até o FIM do dia informado.
export const motivoRecusa = (cupom, hoje = dataDeHoje()) => {
  if (!cupom) return "Código não encontrado. Confira se digitou certo.";
  if (!cupom.ativo) return "Este código foi desativado pela loja.";
  if (cupom.validade < hoje) return `Este código venceu em ${formatarData(cupom.validade)}.`;
  if (cupom.usos >= cupom.limite_usos) return "Este código já atingiu o limite de usos.";
  return "";
};

// Quanto o código desconta. O desconto vale sobre as PEÇAS (o subtotal), não sobre o frete,
// e nunca passa do subtotal: um vale de R$ 100 numa compra de R$ 80 desconta R$ 80.
export const calcularDesconto = (cupom, subtotal) => {
  const valor =
    cupom.tipo === "percentual" ? (subtotal * cupom.valor) / 100 : cupom.valor;
  return arredondar(Math.min(valor, subtotal));
};

// "10% de desconto" ou "R$ 50,00 de desconto"
export const descreverDesconto = (cupom) =>
  cupom.tipo === "percentual"
    ? `${cupom.valor}% de desconto`
    : `${formatarPreco(cupom.valor)} de desconto`;

// Situação para mostrar na lista do admin
export const situacaoCupom = (cupom, hoje = dataDeHoje()) => {
  if (!cupom.ativo) return "Desativado";
  if (cupom.validade < hoje) return "Vencido";
  if (cupom.usos >= cupom.limite_usos) return "Esgotado";
  return "Ativo";
};

// RF14: valida os campos do formulário do admin. Devolve { campo: "mensagem" }.
export const validarCupom = (dados, usosAtuais = 0) => {
  const erros = {};

  if (!validarFormatoCodigo(dados.codigo)) {
    erros.codigo = "Use de 4 a 20 letras, números ou hífen (ex.: BEMVINDO10).";
  }
  if (!CATEGORIAS_CUPOM[dados.categoria]) erros.categoria = "Escolha cupom ou vale-presente.";
  if (!TIPOS_DESCONTO[dados.tipo]) erros.tipo = "Escolha o tipo do desconto.";

  const valor = Number(dados.valor);
  if (!(valor > 0)) {
    erros.valor = "O valor deve ser maior que zero.";
  } else if (dados.tipo === "percentual" && valor > 100) {
    erros.valor = "O percentual vai de 1 a 100.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dados.validade ?? "")) {
    erros.validade = "Informe a data de validade.";
  }

  const limite = Number(dados.limite_usos);
  if (!Number.isInteger(limite) || limite < 1) {
    erros.limite_usos = "O limite de usos é um número inteiro, de 1 para cima.";
  } else if (limite < usosAtuais) {
    erros.limite_usos = `Este código já foi usado ${usosAtuais} vezes: o limite não pode ser menor.`;
  }

  return erros;
};
