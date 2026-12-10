// Testes das regras de quantidade do carrinho (RF06, RF12 e RN-03).
import { describe, expect, it } from "vitest";
import {
  ajustarQuantidade,
  estaAtiva,
  motivoAjuste,
  passoQuantidade,
  podeComprar,
  quantidadeMaxima,
} from "./regrasCarrinho";

const amortecedor = { nome: "Amortecedor", item_seguranca: true, estoque: 5 };
const filtro = { nome: "Filtro de óleo", item_seguranca: false, estoque: 3 };

describe("RN-03: item de segurança é vendido em pares", () => {
  it("anda de 2 em 2; as outras peças, de 1 em 1", () => {
    expect(passoQuantidade(amortecedor)).toBe(2);
    expect(passoQuantidade(filtro)).toBe(1);
  });

  it("o máximo é o maior número PAR que cabe no estoque", () => {
    expect(quantidadeMaxima(amortecedor)).toBe(4); // estoque 5
    expect(quantidadeMaxima({ ...amortecedor, estoque: 6 })).toBe(6);
  });

  it("quantidade ímpar sobe para o próximo par", () => {
    expect(ajustarQuantidade(amortecedor, 3)).toBe(4);
    expect(ajustarQuantidade(amortecedor, 1)).toBe(2);
  });

  it("com só 1 unidade em estoque, não dá para comprar o par", () => {
    expect(podeComprar({ ...amortecedor, estoque: 1 })).toBe(false);
    expect(podeComprar({ ...filtro, estoque: 1 })).toBe(true);
  });
});

describe("ajustarQuantidade: transforma o que o cliente digitou numa quantidade válida", () => {
  it("nunca passa do estoque", () => {
    expect(ajustarQuantidade(filtro, 10)).toBe(3);
  });

  it("nunca fica abaixo do mínimo", () => {
    expect(ajustarQuantidade(filtro, 0)).toBe(1);
    expect(ajustarQuantidade(filtro, -5)).toBe(1);
  });

  it("texto ou número quebrado não quebram a conta", () => {
    expect(ajustarQuantidade(filtro, "abc")).toBe(1);
    expect(ajustarQuantidade(filtro, 2.7)).toBe(2);
  });
});

describe("motivoAjuste: explica ao cliente por que a quantidade mudou", () => {
  it("sem ajuste, sem mensagem", () => {
    expect(motivoAjuste(filtro, 2, 2)).toBe("");
  });

  it("avisa quando passou do estoque", () => {
    expect(motivoAjuste(filtro, 10, 3)).toBe("Só temos 3 em estoque.");
  });

  it("avisa que o item de segurança é vendido em pares", () => {
    expect(motivoAjuste(amortecedor, 3, 4)).toContain("vendido em pares");
  });
});

describe("RF12: peça inativa", () => {
  it("peça antiga, sem o campo 'ativo', conta como ativa", () => {
    expect(estaAtiva({})).toBe(true);
  });

  it("peça inativa não pode ser comprada, mesmo com estoque", () => {
    const inativa = { ...filtro, ativo: false };
    expect(quantidadeMaxima(inativa)).toBe(0);
    expect(podeComprar(inativa)).toBe(false);
  });
});
