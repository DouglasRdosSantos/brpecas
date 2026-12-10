// Testes de integração: CRUD de peças no IndexedDB (RF12 e RN-05).
// Roda o mesmo código da loja, com o banco na memória (fake-indexeddb).
import { beforeEach, describe, expect, it, vi } from "vitest";
import pecasExemplo from "../dados/pecasExemplo";
import { ADMIN_ID, comecarBancoNovo, criarClienteDireto } from "../test/bancoDeTeste";

// A API do fornecedor é trocada por uma função falsa: cada teste decide o que ela devolve.
// Por padrão devolve null (API fora do ar), e a loja usa as peças de exemplo.
vi.mock("../services/apiPecas", () => ({ buscarPecasFornecedor: vi.fn(async () => null) }));

let db;
let api;

beforeEach(async () => {
  comecarBancoNovo();
  db = await import("./db");
  api = await import("../services/apiPecas");
});

// Uma peça nova, válida, para os testes de cadastro
const pecaNova = (dados = {}) => ({
  codigo: "TST-0001",
  nome: "Peça de teste",
  descricao: "",
  preco: 99.9,
  estoque: 5,
  categoria: "Freios",
  marca: "Teste",
  foto: "",
  lado: null,
  par_lado_id: null,
  item_seguranca: false,
  garantia_meses: 6,
  compatibilidades: [],
  ...dados,
});

describe("Primeira abertura do banco", () => {
  it("API fora do ar: grava as 12 peças de exemplo", async () => {
    expect(await db.listarPecas()).toHaveLength(12);
    expect(api.buscarPecasFornecedor).toHaveBeenCalledTimes(1);
  });

  it("API respondeu certo: grava as peças do fornecedor", async () => {
    api.buscarPecasFornecedor.mockResolvedValueOnce([{ ...pecasExemplo[0], id: 50 }]);
    const pecas = await db.listarPecas();
    expect(pecas.map((peca) => peca.id)).toEqual([50]);
  });

  it("API mandou uma peça errada: nenhuma entra e a loja usa as de exemplo", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    api.buscarPecasFornecedor.mockResolvedValueOnce([{ ...pecasExemplo[0], preco: -10 }]);

    expect(await db.listarPecas()).toHaveLength(12);
    expect(aviso).toHaveBeenCalled();
    aviso.mockRestore();
  });

  it("nas próximas consultas, a API não é chamada de novo", async () => {
    await db.listarPecas();
    await db.buscarPeca(1);
    expect(api.buscarPecasFornecedor).toHaveBeenCalledTimes(1);
  });
});

describe("READ: consultar peças", () => {
  it("busca pelo id", async () => {
    expect((await db.buscarPeca(1)).codigo).toBe("AMT-1020");
  });

  it("id que não existe ou que não é número (ex.: /pecas/abc)", async () => {
    expect(await db.buscarPeca(999)).toBeUndefined();
    expect(await db.buscarPeca("abc")).toBeUndefined();
  });
});

describe("CREATE: cadastrar peça", () => {
  it("o administrador cadastra e a peça começa ativa", async () => {
    const resultado = await db.salvarPeca(ADMIN_ID, pecaNova());
    expect(resultado.ok).toBe(true);

    const gravada = await db.buscarPeca(resultado.id);
    expect(gravada.nome).toBe("Peça de teste");
    expect(gravada.ativo).toBe(true);
  });

  it("cliente não pode cadastrar peça", async () => {
    const clienteId = await criarClienteDireto(db.conectarDB);
    const resultado = await db.salvarPeca(clienteId, pecaNova());
    expect(resultado.erros.geral).toBe("Só o administrador pode fazer isso. Entre de novo.");
    expect(await db.listarPecas()).toHaveLength(12);
  });

  it("código repetido é recusado, mesmo com espaços e minúsculas", async () => {
    const resultado = await db.salvarPeca(ADMIN_ID, pecaNova({ codigo: " amt-1020 " }));
    expect(resultado.erros.codigo).toBe('O código  amt-1020  já é da peça "Amortecedor dianteiro" (ID 1).');
  });

  it("dados inválidos não são gravados", async () => {
    const resultado = await db.salvarPeca(ADMIN_ID, pecaNova({ preco: 0 }));
    expect(resultado.erros.preco).toBeDefined();
    expect(await db.listarPecas()).toHaveLength(12);
  });
});

describe("RN-05: peça do lado oposto (o par vale nos dois sentidos)", () => {
  it("ligar o direito ao esquerdo também liga o esquerdo ao direito", async () => {
    const esquerdo = await db.salvarPeca(ADMIN_ID, pecaNova({ codigo: "RET-E", lado: "esquerdo" }));
    const direito = await db.salvarPeca(
      ADMIN_ID,
      pecaNova({ codigo: "RET-D", lado: "direito", par_lado_id: esquerdo.id })
    );

    expect((await db.buscarPeca(esquerdo.id)).par_lado_id).toBe(direito.id);
  });

  it("o par precisa ser do lado oposto", async () => {
    const esquerdo = await db.salvarPeca(ADMIN_ID, pecaNova({ codigo: "RET-E", lado: "esquerdo" }));
    const outroEsquerdo = await db.salvarPeca(
      ADMIN_ID,
      pecaNova({ codigo: "RET-E2", lado: "esquerdo", par_lado_id: esquerdo.id })
    );
    expect(outroEsquerdo.erros.par_lado_id).toContain("precisa ser do lado direito");
  });

  it("trocar o par: o par antigo fica sem par", async () => {
    // Nas peças de exemplo, o farol esquerdo (5) e o direito (6) já são um par
    const novoDireito = await db.salvarPeca(
      ADMIN_ID,
      pecaNova({ codigo: "FRL-NOVO-D", lado: "direito", par_lado_id: 5 })
    );

    expect((await db.buscarPeca(5)).par_lado_id).toBe(novoDireito.id);
    expect((await db.buscarPeca(6)).par_lado_id).toBeNull();
  });
});

describe("UPDATE: alterar peça e estoque", () => {
  it("muda só os campos enviados", async () => {
    await db.atualizarPeca(ADMIN_ID, 4, { preco: 139.9 });
    const peca = await db.buscarPeca(4);
    expect(peca.preco).toBe(139.9);
    expect(peca.nome).toBe("Pastilha de freio dianteira");
  });

  it("atualiza o estoque e recusa estoque negativo", async () => {
    await db.atualizarEstoque(ADMIN_ID, 4, 50);
    expect((await db.buscarPeca(4)).estoque).toBe(50);

    const negativo = await db.atualizarEstoque(ADMIN_ID, 4, -1);
    expect(negativo.erros.estoque).toBeDefined();
    expect((await db.buscarPeca(4)).estoque).toBe(50);
  });
});

describe("DELETE: inativar peça (exclusão lógica)", () => {
  it("a peça inativa continua no banco e pode voltar a ser vendida", async () => {
    await db.mudarSituacaoPeca(ADMIN_ID, 4, false);
    expect((await db.buscarPeca(4)).ativo).toBe(false);
    expect(await db.listarPecas()).toHaveLength(12);

    await db.mudarSituacaoPeca(ADMIN_ID, 4, true);
    expect((await db.buscarPeca(4)).ativo).toBe(true);
  });
});
