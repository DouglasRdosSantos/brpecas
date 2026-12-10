// Testes do formulário de peça do administrador (RF12, RN-05 e RN-06).
import { describe, expect, it } from "vitest";
import pecasExemplo from "../dados/pecasExemplo";
import { chaveCodigo, validarPeca } from "./validarPeca";

const peca = pecasExemplo[0];

describe("validarPeca", () => {
  it("as peças de exemplo passam em todas as regras", () => {
    pecasExemplo.forEach((exemplo) => expect(validarPeca(exemplo)).toEqual({}));
  });

  it("preço zero é recusado", () => {
    expect(validarPeca({ ...peca, preco: 0 }).preco).toBeDefined();
  });

  it("estoque negativo ou quebrado é recusado", () => {
    expect(validarPeca({ ...peca, estoque: -1 }).estoque).toBeDefined();
    expect(validarPeca({ ...peca, estoque: 1.5 }).estoque).toBeDefined();
  });

  it("RN-06: garantia de 3 a 12 meses", () => {
    expect(validarPeca({ ...peca, garantia_meses: 2 }).garantia_meses).toBeDefined();
    expect(validarPeca({ ...peca, garantia_meses: 13 }).garantia_meses).toBeDefined();
    expect(validarPeca({ ...peca, garantia_meses: 3 })).toEqual({});
  });

  it("categoria fora da lista da loja", () => {
    expect(validarPeca({ ...peca, categoria: "Motor" }).categoria).toBe("Escolha uma categoria.");
  });

  it("RN-05: lado só pode ser esquerdo, direito ou nenhum", () => {
    expect(validarPeca({ ...peca, lado: "cima" }).lado).toBeDefined();
  });

  it("o mesmo código com espaços ou minúsculas é a mesma peça", () => {
    expect(chaveCodigo(" amt-1020 ")).toBe(chaveCodigo("AMT-1020"));
  });
});
