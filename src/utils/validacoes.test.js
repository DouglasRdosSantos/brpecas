// Testes das validações do cadastro (RF01, RN-01, RN-02, RNF01) e do chassi (RN-04).
import { describe, expect, it } from "vitest";
import {
  calcularIdade,
  senhaForte,
  validarCadastro,
  validarCelular,
  validarCEP,
  validarChassi,
  validarCNPJ,
  validarCPF,
  validarEmail,
} from "./validacoes";
import { paraTextoData } from "./formatarData";

describe("RN-02: CPF e CNPJ", () => {
  it("aceita CPF válido, com ou sem pontuação", () => {
    expect(validarCPF("529.982.247-25")).toBe(true);
    expect(validarCPF("52998224725")).toBe(true);
  });

  it("recusa CPF com dígito verificador errado", () => {
    expect(validarCPF("529.982.247-24")).toBe(false);
  });

  it("recusa CPF com todos os números iguais (passa na conta, mas não existe)", () => {
    expect(validarCPF("111.111.111-11")).toBe(false);
  });

  it("recusa CPF com quantidade errada de números", () => {
    expect(validarCPF("123")).toBe(false);
  });

  it("aceita CNPJ numérico e o novo CNPJ alfanumérico", () => {
    expect(validarCNPJ("11.222.333/0001-81")).toBe(true);
    expect(validarCNPJ("12.ABC.345/01DE-35")).toBe(true);
  });

  it("recusa CNPJ com dígito errado", () => {
    expect(validarCNPJ("11.222.333/0001-82")).toBe(false);
  });
});

describe("RN-01: idade", () => {
  const hoje = new Date(2026, 11, 9); // 9 de dezembro de 2026

  it("faz 18 anos hoje: já tem 18", () => {
    expect(calcularIdade("2008-12-09", hoje)).toBe(18);
  });

  it("faz 18 anos amanhã: ainda tem 17", () => {
    expect(calcularIdade("2008-12-10", hoje)).toBe(17);
  });

  it("data vazia não vira idade", () => {
    expect(calcularIdade("", hoje)).toBeNaN();
  });
});

describe("RNF01: senha forte", () => {
  it("cliente: 8 caracteres com maiúscula, minúscula, número e símbolo", () => {
    expect(senhaForte("Abcdef1!")).toBe(true);
  });

  it("recusa senha sem símbolo, sem número ou curta", () => {
    expect(senhaForte("Abcdefg1")).toBe(false);
    expect(senhaForte("Abcdefg!")).toBe(false);
    expect(senhaForte("Ab1!")).toBe(false);
  });

  it("administrador precisa de 12 caracteres", () => {
    expect(senhaForte("Abcdef1!", 12)).toBe(false);
    expect(senhaForte("BRPecas@Admin2026", 12)).toBe(true);
  });
});

describe("RN-04: chassi (VIN)", () => {
  it("aceita 17 letras e números, ignorando espaços e minúsculas", () => {
    expect(validarChassi("9BWZZZ377VT004251")).toBe(true);
    expect(validarChassi(" 9bwzzz377vt004251 ")).toBe(true);
  });

  it("recusa as letras I, O e Q (confundem com 1 e 0)", () => {
    expect(validarChassi("9BWZZZ377VT00425I")).toBe(false);
    expect(validarChassi("9BWZZZ377VT00425O")).toBe(false);
    expect(validarChassi("9BWZZZ377VT00425Q")).toBe(false);
  });

  it("recusa tamanho diferente de 17", () => {
    expect(validarChassi("9BWZZZ377VT00425")).toBe(false);
  });
});

describe("Outros campos do cadastro", () => {
  it("e-mail", () => {
    expect(validarEmail("nome@exemplo.com")).toBe(true);
    expect(validarEmail("nome@exemplo")).toBe(false);
    expect(validarEmail("nome exemplo@x.com")).toBe(false);
  });

  it("celular com DDD e o 9 na frente", () => {
    expect(validarCelular("(11) 98765-4321")).toBe(true);
    expect(validarCelular("(11) 8765-4321")).toBe(false);
  });

  it("CEP com 8 números", () => {
    expect(validarCEP("01310-100")).toBe(true);
    expect(validarCEP("0131")).toBe(false);
  });
});

describe("RF01: validarCadastro (o formulário inteiro)", () => {
  // Data de nascimento de quem tem "anos" anos hoje
  const nascidoHa = (anos) => {
    const data = new Date();
    data.setFullYear(data.getFullYear() - anos);
    return paraTextoData(data);
  };

  const cadastroValido = {
    tipo_documento: "CPF",
    nome: "Maria da Silva",
    documento: "529.982.247-25",
    email: "maria@exemplo.com",
    celular: "(11) 98765-4321",
    data_nascimento: nascidoHa(30),
    senha: "Abcdef1!",
    confirmacao: "Abcdef1!",
    aceite: true,
  };

  it("cadastro completo e correto não tem erros", () => {
    expect(validarCadastro(cadastroValido)).toEqual({});
  });

  it("RN-01: menor de 18 anos não pode se cadastrar", () => {
    const erros = validarCadastro({ ...cadastroValido, data_nascimento: nascidoHa(17) });
    expect(erros.data_nascimento).toBe("É preciso ter 18 anos ou mais para se cadastrar.");
  });

  it("nome sem sobrenome", () => {
    expect(validarCadastro({ ...cadastroValido, nome: "Maria" }).nome).toBeDefined();
  });

  it("senhas diferentes", () => {
    expect(validarCadastro({ ...cadastroValido, confirmacao: "Outra1!x" }).confirmacao).toBeDefined();
  });

  it("RNF04: sem aceitar os termos, não cadastra", () => {
    expect(validarCadastro({ ...cadastroValido, aceite: false }).aceite).toBeDefined();
  });
});
