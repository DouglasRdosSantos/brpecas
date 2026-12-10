// Testes do cálculo de frete pelo CEP (RF07).
import { describe, expect, it } from "vitest";
import { calcularFrete, textoPrazo } from "./frete";

describe("Frete pelo CEP", () => {
  it("São Paulo, 1 peça: R$ 14,90 em 2 dias no econômico", () => {
    const [economico] = calcularFrete("01310-100", 1);
    expect(economico).toEqual({ id: "economico", nome: "Econômico", valor: 14.9, prazo_dias: 2 });
  });

  it("cada peça a mais soma R$ 2,50", () => {
    const [economico] = calcularFrete("01310-100", 3);
    expect(economico.valor).toBe(19.9);
  });

  it("expresso custa 70% a mais e chega na metade do tempo", () => {
    const [, expresso] = calcularFrete("90000-000", 1); // RS: R$ 29,90 em 5 dias
    expect(expresso.valor).toBe(50.83);
    expect(expresso.prazo_dias).toBe(3);
  });

  it("CEP incompleto não tem frete", () => {
    expect(calcularFrete("0131", 1)).toEqual([]);
  });

  it("texto do prazo no singular e no plural", () => {
    expect(textoPrazo(1)).toBe("1 dia útil");
    expect(textoPrazo(4)).toBe("4 dias úteis");
  });
});
