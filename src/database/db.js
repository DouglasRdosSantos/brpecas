// database/db.js
import { openDB } from "idb";

const conectarDB = async () => {
  return await openDB("meu-app-db", 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("feeds")) {
        db.createObjectStore("feeds", {
          keyPath: "id",
          autoIncrement: true
        });
      }
    }
  });
};

// CREATE — Cadastrar um feed
export const salvarFeed = async (titulo, conteudo) => {
  const db = await conectarDB();

  return await db.add("feeds", {
    titulo,
    conteudo,
    data: new Date().toISOString()
  });
};

// READ — Consultar um feed pelo ID
export const buscarFeed = async (id) => {
  const db = await conectarDB();
  return await db.get("feeds", Number(id));
};

// READ — Listar todos os feeds
export const listarFeeds = async () => {
  const db = await conectarDB();
  return await db.getAll("feeds");
};

// UPDATE — Atualizar um feed
export const atualizarFeed = async (id, titulo, conteudo) => {
  const db = await conectarDB();
  const feedAtual = await db.get("feeds", Number(id));

  if (!feedAtual) {
    throw new Error("Feed não encontrado.");
  }

  return await db.put("feeds", {
    ...feedAtual, //Spread Operator (cria uma cópia do objeto para alterar alguma propriedade)
    titulo,
    conteudo,
    data: new Date().toISOString()
  });
};

// DELETE — Excluir um feed
export const excluirFeed = async (id) => {
  const db = await conectarDB();
  return await db.delete("feeds", Number(id));
};
