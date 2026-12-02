// database/db.js
import { openDB } from "idb";
import pecasExemplo from "../data/pecasExemplo";

const NOME_BANCO = "br-pecas-db";
const VERSAO = 1;
const TABELA = "pecas";

const conectarDB = async () => {
  return await openDB(NOME_BANCO, VERSAO, {
    // O upgrade só roda quando o banco é criado (ou quando a VERSAO aumenta)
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
    },
  });
};

// O id vem da URL como texto ("5"). Um id que não é número inteiro (ex.: "abc")
// faria o IndexedDB dar erro, então tratamos como "peça não encontrada".
const converterId = (id) => {
  const numero = Number(id);
  return Number.isInteger(numero) ? numero : null;
};

// CREATE — Cadastrar uma peça. Devolve o id que o banco gerou.
export const salvarPeca = async (peca) => {
  const db = await conectarDB();
  return await db.add(TABELA, peca);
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

// UPDATE — Atualizar uma peça
export const atualizarPeca = async (id, dados) => {
  const chave = converterId(id);
  const db = await conectarDB();
  const pecaAtual = chave === null ? undefined : await db.get(TABELA, chave);

  if (!pecaAtual) {
    throw new Error("Peça não encontrada.");
  }

  return await db.put(TABELA, {
    ...pecaAtual, // Spread Operator: copia a peça atual...
    ...dados, // ...e troca só o que veio do formulário
    id: chave, // garante que o id continue o mesmo
  });
};

// DELETE — Excluir uma peça
export const excluirPeca = async (id) => {
  const db = await conectarDB();
  return await db.delete(TABELA, converterId(id));
};
