// Testes das regras de devolução e garantia (RF15, RN-04 e RN-06).
import { describe, expect, it } from "vitest";
import {
  dataEntrega,
  freteSugerido,
  motivosDisponiveis,
  tipoDeAnexoValido,
  validarSolicitacao,
} from "./devolucoes";

// Pedido entregue em 1º de dezembro de 2026, com duas peças de garantias diferentes
const pedido = {
  status: "Entregue",
  entregue_em: "2026-12-01T12:00:00.000Z",
  chassi: null,
  solicitacoes: [],
  itens: [
    { peca_id: 1, nome: "Amortecedor dianteiro", garantia_meses: 12 },
    { peca_id: 7, nome: "Lâmpada H4", garantia_meses: 3 },
  ],
};

const dia = (texto) => new Date(`${texto}T12:00:00.000Z`);

describe("Prazos para pedir a devolução", () => {
  it("antes da entrega, nada pode ser pedido", () => {
    const motivos = motivosDisponiveis({ ...pedido, status: "Enviado" }, dia("2026-12-02"));
    expect(motivos.arrependimento.ok).toBe(false);
    expect(motivos.defeito.ok).toBe(false);
  });

  it("arrependimento: até 7 dias depois da entrega (CDC, art. 49)", () => {
    expect(motivosDisponiveis(pedido, dia("2026-12-05")).arrependimento.ok).toBe(true);
    expect(motivosDisponiveis(pedido, dia("2026-12-10")).arrependimento.ok).toBe(false);
  });

  it("incompatibilidade: até 90 dias depois da entrega", () => {
    expect(motivosDisponiveis(pedido, dia("2026-12-10")).incompatibilidade.ok).toBe(true);
    expect(motivosDisponiveis(pedido, dia("2027-06-01")).incompatibilidade.ok).toBe(false);
  });

  it("defeito: vale até o fim da MAIOR garantia do pedido", () => {
    expect(motivosDisponiveis(pedido, dia("2027-06-01")).defeito.ok).toBe(true);
    expect(motivosDisponiveis(pedido, dia("2028-01-01")).defeito.ok).toBe(false);
  });

  it("pedido antigo, sem 'entregue_em', usa a data do histórico", () => {
    const antigo = {
      ...pedido,
      entregue_em: undefined,
      historico: [{ em: "2026-11-20T10:00:00.000Z", descricao: 'Situação mudou para "Entregue"' }],
    };
    expect(dataEntrega(antigo).toISOString()).toBe("2026-11-20T10:00:00.000Z");
  });
});

describe("RN-04: quem paga o frete da devolução por incompatibilidade", () => {
  it("cliente informou o chassi e a loja confirmou: a loja paga", () => {
    const comChassi = { ...pedido, chassi: "9BWZZZ377VT004251", conferencia_chassi: { confirmada: true } };
    expect(freteSugerido("incompatibilidade", comChassi).quem).toBe("loja");
  });

  it("cliente não informou o chassi: o cliente paga", () => {
    expect(freteSugerido("incompatibilidade", pedido).quem).toBe("cliente");
  });

  it("chassi informado, mas a compatibilidade não foi confirmada: o cliente paga", () => {
    const naoConfirmado = { ...pedido, chassi: "9BWZZZ377VT004251" };
    expect(freteSugerido("incompatibilidade", naoConfirmado).quem).toBe("cliente");
  });

  it("arrependimento e defeito: a loja sempre paga", () => {
    expect(freteSugerido("arrependimento", pedido).quem).toBe("loja");
    expect(freteSugerido("defeito", pedido).quem).toBe("loja");
  });
});

describe("Formulário de solicitação", () => {
  it("arrependimento dentro do prazo não precisa de explicação", () => {
    const dados = { motivo: "arrependimento", itens: [1] };
    expect(validarSolicitacao(dados, pedido, dia("2026-12-05"))).toEqual({});
  });

  it("RN-06: garantia exige nota fiscal E comprovante de instalação", () => {
    const dados = { motivo: "defeito", itens: [1], descricao: "Vazando óleo depois de 2 meses", anexos: {} };
    const erros = validarSolicitacao(dados, pedido, dia("2027-02-01"));
    expect(erros.nota_fiscal).toBeDefined();
    expect(erros.comprovante_instalacao).toBeDefined();
  });

  it("garantia: cada peça marcada precisa estar dentro do prazo dela", () => {
    const dados = {
      motivo: "defeito",
      itens: [7], // lâmpada: 3 meses de garantia, terminou em março de 2027
      descricao: "Queimou depois de pouco uso",
      anexos: { nota_fiscal: {}, comprovante_instalacao: {} },
    };
    expect(validarSolicitacao(dados, pedido, dia("2027-06-01")).itens).toBe("Fora da garantia: Lâmpada H4.");
  });

  it("precisa marcar pelo menos uma peça", () => {
    const erros = validarSolicitacao({ motivo: "arrependimento", itens: [] }, pedido, dia("2026-12-05"));
    expect(erros.itens).toBe("Marque pelo menos uma peça.");
  });

  it("não abre uma segunda solicitação com outra em andamento", () => {
    const comAberta = { ...pedido, solicitacoes: [{ status: "Em análise" }] };
    const erros = validarSolicitacao({ motivo: "arrependimento", itens: [1] }, comAberta, dia("2026-12-05"));
    expect(erros.geral).toBe("Já existe uma solicitação em andamento para este pedido.");
  });

  it("anexo: só imagem ou PDF", () => {
    expect(tipoDeAnexoValido("image/jpeg")).toBe(true);
    expect(tipoDeAnexoValido("application/pdf")).toBe(true);
    expect(tipoDeAnexoValido("text/plain")).toBe(false);
  });
});
