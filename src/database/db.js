// database/db.js
import { openDB } from "idb";
import pecasExemplo from "../data/pecasExemplo";
import adminInicial, { adminSuporte } from "../data/adminInicial";
import { ERRO_ACESSO, ehAdmin } from "./acesso";
import { LADO_OPOSTO, validarPeca } from "../utils/validarPeca";
import gerarCuponsExemplo from "../data/cuponsExemplo";

const NOME_BANCO = "br-pecas-db";
// Versão 1: tabela de peças. Versão 2: tabelas de usuários e de e-mails.
// Versão 3: tabela de pedidos. Versão 4: tabela de cupons e vales-presente (RF09/RF14).
// Versão 5: segundo administrador, o "suporte" (RNF03: um admin desbloqueia o outro).
// Quem já tinha uma versão antiga no navegador ganha as tabelas novas sem perder nada.
const VERSAO = 5;
const TABELA = "pecas";

export const conectarDB = async () => {
  return await openDB(NOME_BANCO, VERSAO, {
    // O upgrade só roda quando o banco é criado (ou quando a VERSAO aumenta).
    // Cada "if" cria só o que ainda não existe.
    upgrade(db, versaoAntiga, versaoNova, transacao) {
      if (!db.objectStoreNames.contains(TABELA)) {
        db.createObjectStore(TABELA, {
          keyPath: "id",
          autoIncrement: true,
        });

        // Na primeira vez, preenche o banco com as peças de exemplo.
        // Elas já têm id (1 a 12), então a próxima peça cadastrada recebe o id 13.
        // Os ids fixos mantêm os pares de lado (par_lado_id) apontando para a peça certa.
        const tabela = transacao.objectStore(TABELA);
        pecasExemplo.forEach((peca) => tabela.add(peca));
      }

      if (!db.objectStoreNames.contains("usuarios")) {
        const usuarios = db.createObjectStore("usuarios", { keyPath: "id", autoIncrement: true });
        // Índices "unique": o próprio banco recusa dois usuários com o mesmo valor.
        // Também deixam a busca por e-mail rápida, sem percorrer a tabela toda.
        usuarios.createIndex("email", "email", { unique: true });
        usuarios.createIndex("documento", "documento", { unique: true });
        usuarios.createIndex("usuario", "usuario", { unique: true }); // só o admin tem
        usuarios.add(adminInicial);
      }

      // E-mails "enviados" pelo sistema (simulação: não existe servidor de e-mail)
      if (!db.objectStoreNames.contains("emails")) {
        db.createObjectStore("emails", { keyPath: "id", autoIncrement: true });
      }

      if (!db.objectStoreNames.contains("pedidos")) {
        const pedidos = db.createObjectStore("pedidos", { keyPath: "id", autoIncrement: true });
        // Para achar rápido os pedidos de um cliente (RN-02 e "Meus pedidos")
        pedidos.createIndex("usuario_id", "usuario_id");
      }

      if (!db.objectStoreNames.contains("cupons")) {
        const cupons = db.createObjectStore("cupons", { keyPath: "id", autoIncrement: true });
        // unique: o banco recusa dois cupons com o mesmo código.
        // O índice também é a forma rápida de achar o cupom pelo código digitado.
        cupons.createIndex("codigo", "codigo", { unique: true });
        gerarCuponsExemplo().forEach((cupom) => cupons.add(cupom));
      }

      // Versão 5: quem já tinha o banco (versão 4 ou menos) também ganha o admin de suporte
      if (versaoAntiga < 5) {
        transacao.objectStore("usuarios").add(adminSuporte);
      }
    },
  });
};

// O id vem da URL como texto ("5"). Um id que não é número inteiro (ex.: "abc")
// faria o IndexedDB dar erro, então tratamos como "peça não encontrada".
const converterId = (id) => {
  const numero = Number(id);
  return Number.isInteger(numero) ? numero : null;
};

// READ — Consultar uma peça pelo ID (devolve undefined se não existir)
export const buscarPeca = async (id) => {
  const chave = converterId(id);
  if (chave === null) return undefined;

  const db = await conectarDB();
  return await db.get(TABELA, chave);
};

// READ — Listar todas as peças
export const listarPecas = async () => {
  const db = await conectarDB();
  return await db.getAll(TABELA);
};

// ---------- RF12: gravação de peças (só o administrador) ----------

// Mesmo código com espaços ou letras minúsculas conta como repetido ("amt-1020 " = "AMT-1020")
const mesmoCodigo = (a, b) => String(a).trim().toUpperCase() === String(b).trim().toUpperCase();

// Grava uma peça nova (id null) ou muda uma que já existe. Todas as funções de
// peça passam por aqui, então as regras valem para cadastro, edição, estoque e inativação.
// Devolve { ok: true, id } ou { ok: false, erros: { campo: "mensagem" } }.
//
// Tudo acontece numa transação só: conferir o código, gravar a peça e acertar o
// par de lado das outras peças acontecem juntos (ou nada acontece).
const gravarPeca = async (adminId, id, dados) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return { ok: false, erros: { geral: ERRO_ACESSO.erro } };

  const transacao = db.transaction(TABELA, "readwrite");
  const tabela = transacao.store;
  const desistir = async (erros) => {
    transacao.abort();
    await transacao.done.catch(() => {}); // o abort faz o "done" falhar: é o esperado
    return { ok: false, erros };
  };

  const atual = id === null ? null : await tabela.get(id);
  if (id !== null && !atual) return desistir({ geral: "Peça não encontrada." });

  // Peça nova começa ativa. Na edição, só troca o que veio em "dados".
  const peca = { ...(atual ?? { ativo: true }), ...dados };
  delete peca.id; // o id não muda (e a peça nova recebe o id do banco)
  if (!peca.lado) {
    peca.lado = null;
    peca.par_lado_id = null; // sem lado, não tem par (RN-05)
  }
  peca.par_lado_id = peca.par_lado_id ?? null;

  const erros = validarPeca(peca);
  if (Object.keys(erros).length > 0) return desistir(erros);

  const todas = await tabela.getAll();

  // O código identifica a peça: não pode haver dois iguais
  const repetida = todas.find((p) => p.id !== id && mesmoCodigo(p.codigo, peca.codigo));
  if (repetida) {
    return desistir({ codigo: `O código ${peca.codigo} já é da peça "${repetida.nome}" (ID ${repetida.id}).` });
  }

  // RN-05: a peça do lado oposto precisa existir e ser mesmo do outro lado
  let par = null;
  if (peca.par_lado_id !== null) {
    if (peca.par_lado_id === id) return desistir({ par_lado_id: "A peça não pode ser o par dela mesma." });
    par = todas.find((p) => p.id === peca.par_lado_id);
    if (!par) return desistir({ par_lado_id: `Não existe peça com o ID ${peca.par_lado_id}.` });
    if (par.lado !== LADO_OPOSTO[peca.lado]) {
      return desistir({
        par_lado_id: `"${par.nome}" precisa ser do lado ${LADO_OPOSTO[peca.lado]} (hoje: ${par.lado ?? "sem lado"}).`,
      });
    }
  }

  const pecaId = id === null ? await tabela.add(peca) : id;
  if (id !== null) await tabela.put({ ...peca, id });

  // O par vale nos DOIS sentidos: ligar o farol esquerdo ao direito liga o direito ao esquerdo.
  const buscar = (outroId) => todas.find((p) => p.id === outroId);

  // 1. O par antigo (se mudou) deixa de apontar para esta peça
  const parAntigo = buscar(atual?.par_lado_id);
  if (parAntigo && parAntigo.id !== peca.par_lado_id && parAntigo.par_lado_id === pecaId) {
    await tabela.put({ ...parAntigo, par_lado_id: null });
  }

  // 2. O par novo passa a apontar para esta peça. Se ele tinha outro par, esse outro fica sem.
  if (par && par.par_lado_id !== pecaId) {
    const exPar = buscar(par.par_lado_id);
    if (exPar && exPar.par_lado_id === par.id) await tabela.put({ ...exPar, par_lado_id: null });
    await tabela.put({ ...par, par_lado_id: pecaId });
  }

  await transacao.done;
  return { ok: true, id: pecaId };
};

// CREATE — Cadastrar uma peça. Toda peça nova começa ativa (à venda).
export const salvarPeca = (adminId, peca) => gravarPeca(adminId, null, peca);

// UPDATE — Atualizar uma peça (só os campos que vierem em "dados")
export const atualizarPeca = (adminId, id, dados) => {
  const chave = converterId(id);
  if (chave === null) return { ok: false, erros: { geral: "Peça não encontrada." } };
  return gravarPeca(adminId, chave, dados);
};

// RF12: em vez de EXCLUIR, a peça é INATIVADA.
// Os pedidos guardam o id da peça (para devolver ao estoque quando um pedido é
// cancelado, por exemplo). Se a peça fosse apagada, esse vínculo se perderia.
// Inativa, ela some da loja, mas continua no banco e pode voltar a ser vendida.
export const mudarSituacaoPeca = (adminId, id, ativo) => atualizarPeca(adminId, id, { ativo: Boolean(ativo) });

// RF12: atualizar só a quantidade em estoque (usado na lista do painel)
export const atualizarEstoque = (adminId, id, estoque) => atualizarPeca(adminId, id, { estoque });

// Primeira mensagem de erro de um resultado (para as telas que mostram uma mensagem só)
export const primeiroErro = (resultado) => resultado.erro ?? Object.values(resultado.erros ?? {})[0];
