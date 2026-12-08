// database/cupons.js
// Cupons de desconto e vales-presente.
// - RF09 (cliente): conferir um código antes de fechar o pedido.
// - RF14 (administrador): criar, editar, desativar e reativar.
//
// O uso do código é contado em pedidos.js, na MESMA transação que grava o pedido:
// assim dois clientes não conseguem usar a última vaga do cupom ao mesmo tempo.
import { conectarDB } from "./db";
import {
  calcularDesconto,
  limparCodigo,
  motivoRecusa,
  validarCupom,
} from "../utils/cupons";

const TABELA = "cupons";

const ERRO_ACESSO = { ok: false, erro: "Só o administrador pode fazer isso. Entre de novo." };

const ehAdmin = async (db, adminId) => (await db.get("usuarios", adminId))?.perfil === "admin";

// ---------- RF09: cliente ----------

// Confere o código e calcula o desconto para mostrar no resumo da compra.
// Só CONFERE: o uso só é contado quando o pedido é confirmado.
export const consultarCupom = async (codigo, subtotal) => {
  const db = await conectarDB();
  const cupom = await db.getFromIndex(TABELA, "codigo", limparCodigo(codigo));

  const motivo = motivoRecusa(cupom);
  if (motivo) return { ok: false, erro: motivo };

  return {
    ok: true,
    // Só o que a tela precisa (o limite e os usos ficam com a loja)
    cupom: { codigo: cupom.codigo, categoria: cupom.categoria, tipo: cupom.tipo, valor: cupom.valor },
    desconto: calcularDesconto(cupom, subtotal),
  };
};

// Pedido cancelado: devolve o uso do código (um vale-presente de uso único volta a valer).
// Recebe a tabela de cupons de uma transação aberta: devolver o uso e cancelar acontecem juntos.
export const devolverUsoCupom = async (tabelaCupons, pedido) => {
  if (!pedido.cupom) return;
  const cupom = await tabelaCupons.index("codigo").get(pedido.cupom.codigo);
  if (cupom && cupom.usos > 0) {
    await tabelaCupons.put({ ...cupom, usos: cupom.usos - 1 });
  }
};

// ---------- RF14: administrador ----------

export const listarCupons = async (adminId) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return [];
  const cupons = await db.getAll(TABELA);
  return cupons.reverse(); // o mais novo primeiro
};

// Cria (sem id) ou edita (com id) um cupom. Devolve { ok: true } ou { ok: false, erros }.
export const salvarCupom = async (adminId, dados, id = null) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return { ok: false, erros: { geral: ERRO_ACESSO.erro } };

  const atual = id ? await db.get(TABELA, id) : null;
  if (id && !atual) return { ok: false, erros: { geral: "Cupom não encontrado." } };

  // Validação de novo aqui: num sistema real, o servidor nunca confia só na tela
  const erros = validarCupom(dados, atual?.usos ?? 0);

  const codigo = limparCodigo(dados.codigo);
  // Trocar o código de um cupom já usado confundiria os pedidos antigos, que guardam o código
  if (atual && atual.usos > 0 && codigo !== atual.codigo) {
    erros.codigo = "Este código já foi usado em pedidos e não pode ser trocado.";
  }
  // Código repetido? (o índice "unique" também recusaria, mas aqui a mensagem fica clara)
  const mesmoCodigo = await db.getFromIndex(TABELA, "codigo", codigo);
  if (mesmoCodigo && mesmoCodigo.id !== id) {
    erros.codigo = "Já existe um cupom com este código.";
  }
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const cupom = {
    ...atual, // na edição, mantém usos, ativo e criado_em
    codigo,
    categoria: dados.categoria,
    tipo: dados.tipo,
    valor: Number(dados.valor),
    validade: dados.validade,
    limite_usos: Number(dados.limite_usos),
  };

  if (atual) {
    await db.put(TABELA, cupom);
  } else {
    await db.add(TABELA, { ...cupom, usos: 0, ativo: true, criado_em: new Date().toISOString() });
  }
  return { ok: true };
};

// Desativar (ativo = false) ou reativar. Como as peças (RF12), o cupom não é apagado:
// os pedidos antigos continuam mostrando qual código foi usado.
export const mudarSituacaoCupom = async (adminId, id, ativo) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const cupom = await db.get(TABELA, id);
  if (!cupom) return { ok: false, erro: "Cupom não encontrado." };

  await db.put(TABELA, { ...cupom, ativo });
  return { ok: true };
};
