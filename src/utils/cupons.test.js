// Testes das regras de cupons e vales-presente (RF09 e RF14).
import { describe, expect, it } from "vitest";
import {
  calcularDesconto,
  descreverDesconto,
  limparCodigo,
  motivoRecusa,
  situacaoCupom,
  validarCupom,
  validarFormatoCodigo,
} from "./cupons";

const HOJE = "2026-12-09";
const cupom = {
  codigo: "BEMVINDO10",
  categoria: "cupom",
  tipo: "percentual",
  valor: 10,
  validade: "2027-12-31",
  limite_usos: 100,
  usos: 0,
  ativo: true,
};

describe("RF09: o cliente pode usar este código?", () => {
  it("código válido não tem motivo de recusa", () => {
    expect(motivoRecusa(cupom, HOJE)).toBe("");
  });

  it("código que não existe", () => {
    expect(motivoRecusa(undefined, HOJE)).toBe("Código não encontrado. Confira se digitou certo.");
  });

  it("código desativado pela loja", () => {
    expect(motivoRecusa({ ...cupom, ativo: false }, HOJE)).toBe("Este código foi desativado pela loja.");
  });

  it("código vencido mostra a data em que venceu", () => {
    expect(motivoRecusa({ ...cupom, validade: "2026-12-08" }, HOJE)).toBe("Este código venceu em 08/12/2026.");
  });

  it("a validade vale até o FIM do dia informado", () => {
    expect(motivoRecusa({ ...cupom, validade: HOJE }, HOJE)).toBe("");
  });

  it("código que já atingiu o limite de usos", () => {
    expect(motivoRecusa({ ...cupom, usos: 100 }, HOJE)).toBe("Este código já atingiu o limite de usos.");
  });

  it("o cliente não precisa digitar igualzinho", () => {
    expect(limparCodigo("  bemvindo 10 ")).toBe("BEMVINDO10");
  });
});

describe("Valor do desconto", () => {
  it("percentual: 10% de R$ 259,80 = R$ 25,98", () => {
    expect(calcularDesconto(cupom, 259.8)).toBe(25.98);
  });

  it("valor fixo: R$ 50,00", () => {
    expect(calcularDesconto({ ...cupom, tipo: "fixo", valor: 50 }, 200)).toBe(50);
  });

  it("vale de R$ 100,00 numa compra de R$ 80,00 desconta só R$ 80,00", () => {
    expect(calcularDesconto({ ...cupom, tipo: "fixo", valor: 100 }, 80)).toBe(80);
  });

  it("descrição para o resumo da compra", () => {
    expect(descreverDesconto(cupom)).toBe("10% de desconto");
    expect(descreverDesconto({ ...cupom, tipo: "fixo", valor: 50 })).toContain("50,00 de desconto");
  });
});

describe("RF14: situação na lista do administrador", () => {
  it("mostra Ativo, Desativado, Vencido ou Esgotado", () => {
    expect(situacaoCupom(cupom, HOJE)).toBe("Ativo");
    expect(situacaoCupom({ ...cupom, ativo: false }, HOJE)).toBe("Desativado");
    expect(situacaoCupom({ ...cupom, validade: "2026-01-01" }, HOJE)).toBe("Vencido");
    expect(situacaoCupom({ ...cupom, usos: 100 }, HOJE)).toBe("Esgotado");
  });
});

describe("RF14: formulário de cupom do administrador", () => {
  it("cupom correto não tem erros", () => {
    expect(validarCupom(cupom)).toEqual({});
  });

  it("código: 4 a 20 letras, números ou hífen", () => {
    expect(validarFormatoCodigo("VALE-100")).toBe(true);
    expect(validarFormatoCodigo("AB")).toBe(false);
    expect(validarFormatoCodigo("CUPOM@10")).toBe(false);
  });

  it("percentual acima de 100% é recusado", () => {
    expect(validarCupom({ ...cupom, valor: 150 }).valor).toBe("O percentual vai de 1 a 100.");
  });

  it("valor zero ou negativo é recusado", () => {
    expect(validarCupom({ ...cupom, valor: 0 }).valor).toBeDefined();
  });

  it("o limite não pode ficar menor que os usos que já aconteceram", () => {
    const erros = validarCupom({ ...cupom, limite_usos: 3 }, 5);
    expect(erros.limite_usos).toContain("já foi usado 5 vezes");
  });
});
