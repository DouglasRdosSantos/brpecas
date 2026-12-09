// database/db.js
import { openDB } from "idb";
import pecasExemplo from "../dados/pecasExemplo";
import adminInicial, { adminSuporte } from "../dados/adminInicial";
import { ERRO_ACESSO, ehAdmin } from "./acesso";
import { LADO_OPOSTO, chaveCodigo, validarPeca } from "../utils/validarPeca";
import gerarCuponsExemplo from "../dados/cuponsExemplo";
import { buscarPecasFornecedor } from "../services/apiPecas";

const NOME_BANCO = "br-pecas-db";
// Versão 1: tabela de peças. Versão 2: tabelas de usuários e de e-mails.
// Versão 3: tabela de pedidos. Versão 4: tabela de cupons e vales-presente (RF09/RF14).
// Versão 5: segundo administrador, o "suporte" (RNF03: um admin desbloqueia o outro).
// Quem já tinha uma versão antiga no navegador ganha as tabelas novas sem perder nada.
const VERSAO = 5;
const TABELA = "pecas";

// Mesmo código com espaços ou letras minúsculas conta como repetido ("amt-1020 " = "AMT-1020")
const mesmoCodigo = (a, b) => chaveCodigo(a) === chaveCodigo(b);

// Desiste de uma transação no meio do caminho (ex.: faltou estoque na 3ª peça do pedido).
// O abort() faz o banco DESFAZER tudo o que a transação já tinha gravado: nada fica pela metade.
// O abort também faz a promessa "done" falhar. Esse erro é o esperado, então o catch o ignora.
// Usado em todos os arquivos de database que gravam em mais de uma tabela ao mesmo tempo.
export const desfazerTransacao = async (transacao) => {
  transacao.abort();
  await transacao.done.catch(() => {});
};

const abrirBanco = () =>
  openDB(NOME_BANCO, VERSAO, {
    // O upgrade só roda quando o banco é criado (ou quando a VERSAO aumenta).
    // Cada "if" cria só o que ainda não existe.
    upgrade(db, versaoAntiga, versaoNova, transacao) {
      // A tabela de peças nasce vazia: quem a preenche é o prepararPecas (mais abaixo),
      // porque o upgrade não pode esperar a resposta da API do fornecedor.
      if (!db.objectStoreNames.contains(TABELA)) {
        db.createObjectStore(TABELA, {
          keyPath: "id",
          autoIncrement: true,
        });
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

// ---------- Peças iniciais: API do fornecedor (ou as de exemplo) ----------

// Confere a lista que veio da API antes de gravar. As peças entram com o id do fornecedor,
// e os pares de lado (par_lado_id) apontam para esses ids, então a lista precisa estar
// certa INTEIRA: se uma peça estiver errada, nenhuma entra e a loja usa as de exemplo.
// Devolve a mensagem do primeiro problema encontrado, ou null se está tudo certo.
const problemaNaLista = (pecas) => {
  if (pecas.length === 0) return "a API não devolveu nenhuma peça";

  const porId = new Map();
  for (const peca of pecas) {
    const nome = `peça "${peca.nome || peca.codigo || "sem nome"}"`;
    if (!Number.isInteger(peca.id) || peca.id < 1) return `${nome} está sem um id válido`;
    if (porId.has(peca.id)) return `o id ${peca.id} aparece duas vezes`;
    if (pecas.some((p) => p !== peca && mesmoCodigo(p.codigo, peca.codigo))) {
      return `o código ${peca.codigo} aparece duas vezes`;
    }

    const erros = Object.values(validarPeca(peca));
    if (erros.length > 0) return `${nome}: ${erros[0]}`;
    porId.set(peca.id, peca);
  }

  // RN-05: o par de lado tem que existir, ser do lado oposto e apontar de volta
  for (const peca of pecas) {
    if (peca.par_lado_id === null) continue;
    const par = porId.get(peca.par_lado_id);
    if (!peca.lado) return `peça "${peca.nome}" tem par, mas não tem lado`;
    if (!par) return `peça "${peca.nome}" aponta para o par ${peca.par_lado_id}, que não existe`;
    if (par.lado !== LADO_OPOSTO[peca.lado] || par.par_lado_id !== peca.id) {
      return `peça "${peca.nome}" e o par dela (id ${par.id}) não combinam`;
    }
  }
  return null;
};

// Fotos antigas: antes das ilustrações de public/fotos, as peças guardavam a foto como um
// endereço do placehold.co (um quadro cinza com o nome escrito). O banco fica no navegador e
// NÃO muda quando o código muda: quem abriu a loja antes continuava com esses endereços.
// Aqui, as peças de exemplo (achadas pelo código) que ainda têm foto do placehold.co
// ganham a ilustração nova. Peça cadastrada pelo admin, com outra foto, não muda.
const FOTO_ANTIGA = "https://placehold.co/";
const fotoNovaPorCodigo = new Map(pecasExemplo.map((peca) => [chaveCodigo(peca.codigo), peca.foto]));

const trocarFotosAntigas = async (db) => {
  const transacao = db.transaction(TABELA, "readwrite");
  const pecas = await transacao.store.getAll();
  for (const peca of pecas) {
    const fotoNova = fotoNovaPorCodigo.get(chaveCodigo(peca.codigo));
    if (fotoNova && String(peca.foto ?? "").startsWith(FOTO_ANTIGA)) {
      await transacao.store.put({ ...peca, foto: fotoNova });
    }
  }
  await transacao.done;
};

// Na primeira vez que a loja abre, a tabela de peças está vazia (peça nunca é apagada,
// só inativada, então vazia = banco novo). Aí ela é preenchida com o catálogo do
// fornecedor (API externa) ou, se a API não responder ou vier errada, com as de exemplo.
// Nas outras vezes, não chama a API: só troca as fotos antigas, se ainda houver.
const prepararPecas = async (db) => {
  if ((await db.count(TABELA)) > 0) {
    await trocarFotosAntigas(db);
    return;
  }

  const doFornecedor = await buscarPecasFornecedor(); // null se a API não deu certo
  let pecas = pecasExemplo;
  if (doFornecedor) {
    const problema = problemaNaLista(doFornecedor);
    // replace: algumas mensagens do validarPeca já terminam com ponto
    if (problema) console.warn(`API de peças: ${problema.replace(/\.$/, "")}. Usando as peças de exemplo.`);
    else pecas = doFornecedor;
  }

  const transacao = db.transaction(TABELA, "readwrite");
  // Outra aba pode ter preenchido a tabela enquanto esta esperava a API: confere de novo
  // DENTRO da transação (o navegador não deixa duas abas gravarem na tabela ao mesmo tempo).
  if ((await transacao.store.count()) === 0) {
    // Os ids vêm prontos (1, 2, 3...), então a próxima peça cadastrada pelo admin
    // recebe o id seguinte ao maior deles.
    await Promise.all([...pecas.map((peca) => transacao.store.add(peca)), transacao.done]);
  } else {
    await transacao.done;
  }
};

// Só prepara as peças uma vez por visita (e não a cada consulta ao banco).
// Se der algum erro, tenta de novo na próxima conexão.
let pecasProntas = null;

// Todo acesso ao banco passa por aqui. Os outros arquivos (pedidos, devoluções...)
// leem a tabela de peças direto, então ela precisa estar preenchida antes de qualquer um.
export const conectarDB = async () => {
  const db = await abrirBanco();
  pecasProntas ??= prepararPecas(db).catch((erro) => {
    console.error("Não foi possível preparar as peças iniciais:", erro);
    pecasProntas = null;
  });
  await pecasProntas;
  return db;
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
    await desfazerTransacao(transacao);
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

// CREATE — Importar uma peça do catálogo do fornecedor (página ImportarPecas).
// "catalogo" é a lista inteira do fornecedor. Ela serve para achar o par de lado (RN-05):
// o fornecedor aponta o par pelo id DELE, e na loja o par é achado pelo CÓDIGO, porque
// na loja a peça recebe um id novo.
// Só liga o par se ele já está na loja, é do lado oposto e ainda não tem par. Senão a peça
// entra sem par e, quando o par for importado, a ligação é feita nos dois sentidos.
export const importarPecaFornecedor = async (adminId, peca, catalogo) => {
  const db = await conectarDB();
  const daLoja = await db.getAll(TABELA);

  const parNoFornecedor = catalogo.find((p) => p.id === peca.par_lado_id);
  const parNaLoja = parNoFornecedor
    ? daLoja.find((p) => mesmoCodigo(p.codigo, parNoFornecedor.codigo))
    : null;
  const ligarPar =
    parNaLoja && parNaLoja.par_lado_id === null && parNaLoja.lado === LADO_OPOSTO[peca.lado];

  // O id do fornecedor não vai para o banco: a peça nova recebe o id da loja
  const dados = { ...peca, par_lado_id: ligarPar ? parNaLoja.id : null };
  delete dados.id;
  // O gravarPeca confere tudo de novo (código repetido, campos, par) e é só para admin
  return salvarPeca(adminId, dados);
};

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

// ---------- Atualizar o catálogo das peças que a loja já tem (página ImportarPecas) ----------

// Campos do CATÁLOGO: quem cuida deles é o fornecedor. Preço, estoque, situação
// (ativa/inativa), lado e par NÃO estão aqui: continuam os da loja, porque são
// decisões do administrador.
const CAMPOS_DO_CATALOGO = ["nome", "descricao", "foto", "marca", "compatibilidades"];

// UPDATE — Copia os CAMPOS_DO_CATALOGO do fornecedor para as peças que a loja já tem.
// Serve, por exemplo, para as fotos novas chegarem a quem já tinha as peças no banco.
// A peça é achada pelo CÓDIGO (o id do fornecedor pode ser de outra peça na loja).
// Peça que a loja não tem é ignorada: essa entra pelo botão "Importar" de cada peça.
// "catalogo" é a lista do fornecedor já arrumada (arrumarPeca), como no importarPecaFornecedor.
// Devolve { ok: true, atualizadas, iguais } ou { ok: false, erro }.
// Tudo numa transação só: ou todas as peças são atualizadas, ou nada muda.
export const atualizarCatalogoFornecedor = async (adminId, catalogo) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return { ok: false, erro: ERRO_ACESSO.erro };

  // A mesma conferência das peças iniciais: catálogo com erro não grava nada
  const problema = problemaNaLista(catalogo);
  if (problema) {
    return { ok: false, erro: `O catálogo do fornecedor veio com erro (${problema.replace(/\.$/, "")}). Nada foi atualizado.` };
  }

  const transacao = db.transaction(TABELA, "readwrite");
  const tabela = transacao.store;
  const daLoja = await tabela.getAll();
  const resumo = { atualizadas: 0, iguais: 0 };

  for (const doFornecedor of catalogo) {
    const atual = daLoja.find((p) => mesmoCodigo(p.codigo, doFornecedor.codigo));
    if (!atual) continue; // a loja ainda não tem esta peça

    // JSON.stringify compara também a lista de compatibilidades
    const mudou = CAMPOS_DO_CATALOGO.some(
      (campo) => JSON.stringify(atual[campo]) !== JSON.stringify(doFornecedor[campo])
    );
    if (!mudou) {
      resumo.iguais++;
      continue;
    }
    const atualizada = { ...atual };
    CAMPOS_DO_CATALOGO.forEach((campo) => (atualizada[campo] = doFornecedor[campo]));
    await tabela.put(atualizada);
    resumo.atualizadas++;
  }

  await transacao.done;
  return { ok: true, ...resumo };
};

// Primeira mensagem de erro de um resultado (para as telas que mostram uma mensagem só)
export const primeiroErro = (resultado) => resultado.erro ?? Object.values(resultado.erros ?? {})[0];
