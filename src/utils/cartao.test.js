// Testes das regras do cartão de crédito (RF08, RF10 e RNF04).
import { describe, expect, it } from "vitest";
import {
  cartaoVencido,
  detectarBandeira,
  formatarNumeroCartao,
  formatarValidade,
  opcoesParcelas,
  validarCVV,
  validarDadosCartao,
  validarNumeroCartao,
  validarValidade,
} from "./cartao";

describe("Número do cartão (algoritmo de Luhn)", () => {
  it("aceita os cartões de teste do gateway simulado", () => {
    expect(validarNumeroCartao("4111 1111 1111 1111")).toBe(true);
    expect(validarNumeroCartao("5555 5555 5555 4444")).toBe(true);
    expect(validarNumeroCartao("4000 0000 0000 0002")).toBe(true);
  });

  it("recusa um número com o último dígito trocado", () => {
    expect(validarNumeroCartao("4111 1111 1111 1112")).toBe(false);
  });

  it("recusa número curto demais", () => {
    expect(validarNumeroCartao("4111")).toBe(false);
  });
});

describe("Bandeira", () => {
  it("descobre a bandeira pelos primeiros números", () => {
    expect(detectarBandeira("4111111111111111")).toBe("Visa");
    expect(detectarBandeira("5555555555554444")).toBe("Mastercard");
    expect(detectarBandeira("378282246310005")).toBe("Amex");
  });

  it("Elo começa com números que também são de Visa: a Elo vem antes", () => {
    expect(detectarBandeira("4011780000000000")).toBe("Elo");
  });

  it("número desconhecido não tem bandeira", () => {
    expect(detectarBandeira("9999999999999999")).toBeNull();
  });
});

describe("Validade (MM/AA)", () => {
  const hoje = new Date(2026, 11, 9); // 9 de dezembro de 2026

  it("o cartão vale até o último dia do mês impresso", () => {
    expect(validarValidade("12/26", hoje)).toBe(true);
  });

  it("mês passado já venceu", () => {
    expect(validarValidade("11/26", hoje)).toBe(false);
  });

  it("mês 13 não existe", () => {
    expect(validarValidade("13/27", hoje)).toBe(false);
  });

  it("validade de mais de 20 anos é recusada", () => {
    expect(validarValidade("12/50", hoje)).toBe(false);
  });

  it("cartão salvo vencido", () => {
    expect(cartaoVencido({ validade: "01/26" }, hoje)).toBe(true);
  });
});

describe("CVV", () => {
  it("Amex tem 4 números; as outras bandeiras, 3", () => {
    expect(validarCVV("1234", "Amex")).toBe(true);
    expect(validarCVV("123", "Amex")).toBe(false);
    expect(validarCVV("123", "Visa")).toBe(true);
    expect(validarCVV("12a", "Visa")).toBe(false);
  });
});

describe("Parcelas: até 6x, com parcela mínima de R$ 30,00", () => {
  it("R$ 100,00 dá no máximo 3 parcelas", () => {
    const opcoes = opcoesParcelas(100);
    expect(opcoes).toHaveLength(3);
    expect(opcoes[2]).toEqual({ vezes: 3, valor: 33.33 });
  });

  it("nunca passa de 6 parcelas", () => {
    expect(opcoesParcelas(5000)).toHaveLength(6);
  });

  it("compra abaixo de R$ 30,00 é só à vista", () => {
    expect(opcoesParcelas(20)).toEqual([{ vezes: 1, valor: 20 }]);
  });
});

describe("Formulário do cartão", () => {
  const anoQueVem = String((new Date().getFullYear() + 1) % 100).padStart(2, "0");

  it("cartão correto não tem erros", () => {
    const erros = validarDadosCartao({
      numero: "4111 1111 1111 1111",
      nome: "MARIA SILVA",
      validade: `12/${anoQueVem}`,
      cvv: "123",
    });
    expect(erros).toEqual({});
  });

  it("mostra um erro para cada campo errado", () => {
    const erros = validarDadosCartao({ numero: "4111", nome: "", validade: "13/99", cvv: "1" });
    expect(Object.keys(erros).sort()).toEqual(["cvv", "nome", "numero", "validade"]);
  });

  it("formata enquanto a pessoa digita", () => {
    expect(formatarNumeroCartao("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatarValidade("1229")).toBe("12/29");
  });
});
