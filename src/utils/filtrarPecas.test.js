// Testes da busca, dos filtros e da ordenação do catálogo (RF04 e RF05).
// Usa as peças de exemplo da loja (dados/pecasExemplo.js).
import { describe, expect, it } from "vitest";
import pecasExemplo from "../dados/pecasExemplo";
import {
  combinaVeiculo,
  contarPor,
  filtrarPecas,
  listarModelos,
  normalizar,
  ordenarPecas,
  pontuarBusca,
  sugerirPecas,
} from "./filtrarPecas";

const nomes = (resultado) => resultado.map(({ peca }) => peca.nome);
const amortecedorDianteiro = pecasExemplo.find((peca) => peca.codigo === "AMT-1020");

describe("Busca por texto", () => {
  it("ignora acentos, maiúsculas e espaços nas pontas", () => {
    expect(normalizar("  Lâmpada ")).toBe("lampada");
  });

  it("'lampada' sem acento encontra a Lâmpada H4, em primeiro lugar", () => {
    const resultado = filtrarPecas(pecasExemplo, "lampada", {});
    expect(nomes(resultado)).toContain("Lâmpada H4 60/55W");
    // Os faróis também aparecem (a descrição deles fala da lâmpada),
    // mas a peça com "lâmpada" no NOME vem antes na relevância
    expect(ordenarPecas(resultado, "relevancia")[0].nome).toBe("Lâmpada H4 60/55W");
  });

  it("código exato vale mais que o nome", () => {
    expect(pontuarBusca(amortecedorDianteiro, "amt-1020")).toBeGreaterThanOrEqual(100);
  });

  it("busca vazia mostra todas as peças", () => {
    expect(filtrarPecas(pecasExemplo, "", {})).toHaveLength(pecasExemplo.length);
  });

  it("autocompletar devolve no máximo a quantidade pedida", () => {
    expect(sugerirPecas(pecasExemplo, "filtro", 2)).toHaveLength(2);
  });
});

describe("Filtro por veículo (montadora, modelo e ano)", () => {
  it("o amortecedor serve no Gol 2015", () => {
    expect(combinaVeiculo(amortecedorDianteiro, { montadora: "Volkswagen", modelo: "Gol", ano: 2015 })).toBe(true);
  });

  it("mas não no Gol 2019 (fora da faixa 2013 a 2018)", () => {
    expect(combinaVeiculo(amortecedorDianteiro, { montadora: "Volkswagen", modelo: "Gol", ano: 2019 })).toBe(false);
  });

  it("nem em outra montadora", () => {
    expect(combinaVeiculo(amortecedorDianteiro, { montadora: "Fiat" })).toBe(false);
  });

  it("os modelos listados são só os da montadora escolhida", () => {
    expect(listarModelos(pecasExemplo, "Toyota")).toEqual(["Corolla", "Etios", "Hilux"]);
  });
});

describe("Filtros de marca e preço", () => {
  it("uma marca", () => {
    expect(filtrarPecas(pecasExemplo, "", { marca: "Bosch" })).toHaveLength(2);
  });

  it("várias marcas, separadas por vírgula (como fica na URL)", () => {
    expect(filtrarPecas(pecasExemplo, "", { marca: "Bosch,Cobreq" })).toHaveLength(3);
  });

  it("preço máximo de R$ 40,00", () => {
    const resultado = filtrarPecas(pecasExemplo, "", { precoMax: "40" });
    expect(resultado.every(({ peca }) => peca.preco <= 40)).toBe(true);
    expect(resultado).toHaveLength(4);
  });

  it("a contagem de uma marca não some quando ela própria está marcada", () => {
    const contagem = contarPor(pecasExemplo, "", { marca: "Bosch" }, "marca");
    expect(contagem.Bosch).toBe(2);
    expect(contagem.Cobreq).toBe(1);
  });
});

describe("Ordenação", () => {
  const todas = filtrarPecas(pecasExemplo, "", {});

  it("menor preço primeiro", () => {
    expect(ordenarPecas(todas, "menor-preco")[0].nome).toBe("Filtro de óleo");
  });

  it("maior preço primeiro", () => {
    expect(ordenarPecas(todas, "maior-preco")[0].preco).toBe(459.9);
  });

  it("não muda a lista original", () => {
    const copia = [...todas];
    ordenarPecas(todas, "nome");
    expect(todas).toEqual(copia);
  });
});
