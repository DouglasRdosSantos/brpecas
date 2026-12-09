// Regras de uma peça (RF12). Função "pura": usada pelo formulário (FormPeca)
// e pelo banco (db.js), que confere tudo de novo antes de gravar.
// As regras que dependem do banco (código repetido, peça do lado oposto) ficam no db.js.
import { categorias } from "../dados/categorias";

export const LADO_OPOSTO = { esquerdo: "direito", direito: "esquerdo" };

// O código identifica a peça (ex.: AMT-1020). Para comparar dois códigos, ignoramos espaços
// nas pontas e maiúsculas/minúsculas: "amt-1020 " e "AMT-1020" são a mesma peça.
// Usado pelo banco (db.js, para não aceitar código repetido) e pela tela de importação.
export const chaveCodigo = (codigo) => String(codigo ?? "").trim().toUpperCase();

// Recebe a peça já no formato do banco (números como número, lado null quando não há).
// Devolve { campo: "mensagem" }; vazio quer dizer que está tudo certo.
export const validarPeca = (peca) => {
  const erros = {};
  const texto = (valor) => String(valor ?? "").trim();

  if (texto(peca.nome) === "") erros.nome = "Informe o nome da peça.";
  if (texto(peca.codigo) === "") erros.codigo = "Informe o código da peça.";
  if (!categorias.includes(peca.categoria)) erros.categoria = "Escolha uma categoria.";
  if (texto(peca.marca) === "") erros.marca = "Informe a marca.";

  // !(x > 0) também pega texto vazio e NaN (Number("abc"))
  if (!(peca.preco > 0)) erros.preco = "O preço deve ser maior que zero.";

  if (!Number.isInteger(peca.estoque) || peca.estoque < 0) {
    erros.estoque = "O estoque deve ser um número inteiro igual ou maior que zero.";
  }

  if (!(peca.garantia_meses >= 3 && peca.garantia_meses <= 12)) {
    erros.garantia_meses = "A garantia deve ser de 3 a 12 meses.";
  }

  if (peca.lado !== null && !LADO_OPOSTO[peca.lado]) erros.lado = "Escolha esquerdo, direito ou não se aplica.";

  // RN-05: o par só existe se a peça tem lado; o id é um número inteiro
  if (peca.par_lado_id !== null && (!Number.isInteger(peca.par_lado_id) || peca.par_lado_id < 1)) {
    erros.par_lado_id = "Informe o ID (número) da peça do lado oposto.";
  }

  return erros;
};
