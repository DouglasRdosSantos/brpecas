// Testes de integração: criação e cancelamento de pedidos no IndexedDB (RF07, RF09, RN-02, RN-03).
// Roda o mesmo código da loja, com o banco na memória (fake-indexeddb).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_ID, ENDERECO_SP, comecarBancoNovo, criarClienteDireto } from "../test/bancoDeTeste";

// A API do fornecedor não é chamada nos testes: a loja usa as peças de exemplo
vi.mock("../services/apiPecas", () => ({ buscarPecasFornecedor: vi.fn(async () => null) }));

// Peças de exemplo usadas aqui (dados/pecasExemplo.js)
const AMORTECEDOR = 1; // item de segurança, estoque 10
const PASTILHA = 4; // R$ 129,90, estoque 20
const FAROL_ESQUERDO = 5; // estoque 4

let db;
let pedidos;
let pagamentos;
let clienteId;

beforeEach(async () => {
  comecarBancoNovo();
  db = await import("./db");
  pedidos = await import("./pedidos");
  pagamentos = await import("./pagamentos");
  clienteId = await criarClienteDireto(db.conectarDB);
});

const comprar = (itens, extras = {}) =>
  pedidos.criarPedido({ usuarioId: clienteId, itens, endereco: ENDERECO_SP, modalidadeFrete: "economico", ...extras });

const estoque = async (id) => (await db.buscarPeca(id)).estoque;
const buscarCupom = async (codigo) => (await db.conectarDB()).getFromIndex("cupons", "codigo", codigo);

describe("Criar pedido", () => {
  it("grava o pedido com as contas refeitas pelo banco e baixa o estoque", async () => {
    const resultado = await comprar([{ id: PASTILHA, quantidade: 2 }]);
    expect(resultado.ok).toBe(true);

    const pedido = await pedidos.buscarPedido(resultado.id, clienteId);
    expect(pedido.numero).toBe("BR-000001");
    expect(pedido.status).toBe("Pendente de pagamento");
    expect(pedido.subtotal).toBe(259.8); // 2 × R$ 129,90
    expect(pedido.frete.valor).toBe(17.4); // R$ 14,90 + R$ 2,50 da 2ª peça
    expect(pedido.total).toBe(277.2);
    expect(await estoque(PASTILHA)).toBe(18);
  });

  it("o pedido guarda uma cópia do preço: mudar o preço depois não muda o pedido", async () => {
    const { id } = await comprar([{ id: PASTILHA, quantidade: 1 }]);
    await db.atualizarPeca(ADMIN_ID, PASTILHA, { preco: 999 });

    const pedido = await pedidos.buscarPedido(id, clienteId);
    expect(pedido.itens[0].preco).toBe(129.9);
  });

  it("um cliente não vê o pedido de outro", async () => {
    const { id } = await comprar([{ id: PASTILHA, quantidade: 1 }]);
    expect(await pedidos.buscarPedido(id, clienteId + 1)).toBeUndefined();
  });

  it("só cliente pode comprar (o administrador não)", async () => {
    const resultado = await pedidos.criarPedido({
      usuarioId: ADMIN_ID,
      itens: [{ id: PASTILHA, quantidade: 1 }],
      endereco: ENDERECO_SP,
      modalidadeFrete: "economico",
    });
    expect(resultado).toEqual({ ok: false, erro: "Entre com uma conta de cliente para comprar." });
  });
});

describe("Transação: nada fica pela metade", () => {
  it("faltou estoque na 2ª peça: o estoque da 1ª volta e nenhum pedido é gravado", async () => {
    const resultado = await comprar([
      { id: PASTILHA, quantidade: 2 },
      { id: FAROL_ESQUERDO, quantidade: 99 },
    ]);

    expect(resultado).toEqual({ ok: false, erro: "Farol esquerdo: só temos 4 em estoque. Ajuste o carrinho." });
    expect(await estoque(PASTILHA)).toBe(20);
    expect(await pedidos.listarPedidosDoCliente(clienteId)).toHaveLength(0);
  });

  it("RN-03: item de segurança em quantidade ímpar é recusado pelo banco", async () => {
    const resultado = await comprar([{ id: AMORTECEDOR, quantidade: 3 }]);
    expect(resultado).toEqual({ ok: false, erro: "Amortecedor dianteiro é vendido somente em pares." });
    expect(await estoque(AMORTECEDOR)).toBe(10);
  });

  it("quantidade negativa ou quebrada (carrinho mexido no DevTools) é recusada", async () => {
    for (const quantidade of [-3, 1.5, 0]) {
      const resultado = await comprar([{ id: PASTILHA, quantidade }]);
      expect(resultado.ok).toBe(false);
    }
    expect(await estoque(PASTILHA)).toBe(20);
  });

  it("RF12: peça inativada depois de ir para o carrinho não é vendida", async () => {
    await db.mudarSituacaoPeca(ADMIN_ID, PASTILHA, false);
    const resultado = await comprar([{ id: PASTILHA, quantidade: 1 }]);
    expect(resultado.erro).toBe("Uma das peças do carrinho não está mais à venda.");
  });

  it("RN-04: chassi informado precisa ser válido", async () => {
    const resultado = await comprar([{ id: PASTILHA, quantidade: 1 }], { chassi: "123" });
    expect(resultado.erro).toBe("O chassi informado é inválido.");
  });

  it("RN-02: CPF inválido é barrado na primeira compra", async () => {
    clienteId = await criarClienteDireto(db.conectarDB, { documento: "11111111111" });
    const resultado = await comprar([{ id: PASTILHA, quantidade: 1 }]);
    expect(resultado.erro).toBe("Não conseguimos validar o CPF da sua conta. Fale com o atendimento.");
  });
});

describe("RF09: cupons e vales-presente no pedido", () => {
  it("cupom de 10% desconta das peças e conta um uso", async () => {
    const { id } = await comprar([{ id: PASTILHA, quantidade: 2 }], { codigoCupom: "bemvindo10" });
    const pedido = await pedidos.buscarPedido(id, clienteId);

    expect(pedido.desconto).toBe(25.98);
    expect(pedido.total).toBe(251.22); // 259,80 − 25,98 + 17,40 de frete
    expect((await buscarCupom("BEMVINDO10")).usos).toBe(1);
  });

  it("cupom vencido: o pedido não é gravado e o estoque não muda", async () => {
    const resultado = await comprar([{ id: PASTILHA, quantidade: 1 }], { codigoCupom: "NATAL2025" });
    expect(resultado.ok).toBe(false);
    expect(resultado.cupomRecusado).toBe(true);
    expect(await estoque(PASTILHA)).toBe(20);
  });

  it("vale-presente de uso único não pode ser usado duas vezes", async () => {
    const primeira = await comprar([{ id: PASTILHA, quantidade: 1 }], { codigoCupom: "VALE-100" });
    const segunda = await comprar([{ id: PASTILHA, quantidade: 1 }], { codigoCupom: "VALE-100" });

    expect(primeira.ok).toBe(true);
    expect(segunda.ok).toBe(false);
    expect(segunda.erro).toContain("limite de usos");
  });
});

describe("Cancelar pedido", () => {
  it("devolve o estoque, devolve o uso do cupom e marca como Cancelado", async () => {
    const { id } = await comprar([{ id: PASTILHA, quantidade: 2 }], { codigoCupom: "VALE-100" });
    expect(await estoque(PASTILHA)).toBe(18);

    const resultado = await pagamentos.cancelarPedido(id, clienteId);

    expect(resultado.ok).toBe(true);
    expect(await estoque(PASTILHA)).toBe(20);
    expect((await buscarCupom("VALE-100")).usos).toBe(0); // o vale volta a valer
    expect((await pedidos.buscarPedido(id, clienteId)).status).toBe("Cancelado");
  });

  it("pedido cancelado não pode ser cancelado de novo", async () => {
    const { id } = await comprar([{ id: PASTILHA, quantidade: 1 }]);
    await pagamentos.cancelarPedido(id, clienteId);

    const deNovo = await pagamentos.cancelarPedido(id, clienteId);
    expect(deNovo.ok).toBe(false);
    expect(await estoque(PASTILHA)).toBe(20); // não devolveu o estoque duas vezes
  });
});
