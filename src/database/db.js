// database/db.js
import { openDB } from "idb";
import pecasExemplo from "../data/pecasExemplo";
import adminInicial from "../data/adminInicial";
import gerarCuponsExemplo from "../data/cuponsExemplo";

const NOME_BANCO = "br-pecas-db";
// Versão 1: tabela de peças. Versão 2: tabelas de usuários e de e-mails.
// Versão 3: tabela de pedidos. Versão 4: tabela de cupons e vales-presente (RF09/RF14).
// Quem já tinha uma versão antiga no navegador ganha as tabelas novas sem perder nada.
const VERSAO = 4;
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
// Toda peça nova começa ativa (à venda).
export const salvarPeca = async (peca) => {
  const db = await conectarDB();
  return await db.add(TABELA, { ...peca, ativo: true });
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

// RF12: em vez de EXCLUIR, a peça é INATIVADA.
// Os pedidos guardam o id da peça (para devolver ao estoque quando um pedido é
// cancelado, por exemplo). Se a peça fosse apagada, esse vínculo se perderia.
// Inativa, ela some da loja, mas continua no banco e pode voltar a ser vendida.
export const mudarSituacaoPeca = async (id, ativo) => {
  return await atualizarPeca(id, { ativo });
};

// RF12: atualizar só a quantidade em estoque (usado na lista do painel)
export const atualizarEstoque = async (id, estoque) => {
  return await atualizarPeca(id, { estoque });
};
