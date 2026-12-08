// database/devolucoes.js
// Devolução e garantia (RF15, RN-04 e RN-06).
//
// As solicitações ficam DENTRO do pedido (pedido.solicitacoes), como os itens:
// uma solicitação sempre pertence a um pedido e é lida junto com ele.
// Assim não foi preciso criar outra tabela nem mudar a versão do banco.
import { conectarDB } from "./db";
import { enviarEmail } from "./emails";
import {
  MOTIVOS,
  STATUS_SOLICITACAO,
  TAMANHO_MAXIMO_ANEXO,
  tipoDeAnexoValido,
  validarSolicitacao,
} from "../utils/devolucoes";

const ERRO_ACESSO = { ok: false, erro: "Só o administrador pode fazer isso. Entre de novo." };

const ehAdmin = async (db, adminId) => (await db.get("usuarios", adminId))?.perfil === "admin";

// Pedidos feitos antes do RF15 não guardaram a garantia de cada item:
// completamos com a garantia atual da peça no catálogo.
export const completarGarantias = async (db, pedido) => {
  if (pedido.itens.every((item) => item.garantia_meses)) return pedido;
  const itens = await Promise.all(
    pedido.itens.map(async (item) => {
      if (item.garantia_meses) return item;
      const peca = await db.get("pecas", item.peca_id);
      return { ...item, garantia_meses: peca?.garantia_meses ?? null };
    })
  );
  return { ...pedido, itens };
};

// Confere um anexo: tem que ser imagem ou PDF de até 3 MB (o texto "data:..." vem da tela)
const anexoValido = (anexo) =>
  anexo &&
  tipoDeAnexoValido(anexo.tipo) &&
  anexo.tamanho <= TAMANHO_MAXIMO_ANEXO &&
  String(anexo.dados).startsWith(`data:${anexo.tipo}`);

const avisarCliente = async (db, pedido, assunto, texto) => {
  const cliente = await db.get("usuarios", pedido.usuario_id);
  if (!cliente) return;
  await enviarEmail({
    para: cliente.email,
    assunto,
    texto: `Olá, ${cliente.nome}! ${texto}`,
    link: `/pedidos/${pedido.id}`,
    textoLink: "Ver o pedido",
  });
};

// ---------- Cliente ----------

// Abre uma solicitação. dados: { motivo, itens: [peca_id], descricao, anexos }.
// Devolve { ok: true } ou { ok: false, erros }.
export const abrirSolicitacao = async (usuarioId, pedidoId, dados) => {
  const db = await conectarDB();
  const lido = await db.get("pedidos", Number(pedidoId));
  if (!lido || lido.usuario_id !== usuarioId) {
    return { ok: false, erros: { geral: "Pedido não encontrado." } };
  }

  // A conferência acontece de novo aqui (a tela pode ter ficado aberta e o prazo acabado)
  const pedido = await completarGarantias(db, lido);
  const erros = validarSolicitacao(dados, pedido);
  if (dados.motivo === "defeito") {
    if (dados.anexos?.nota_fiscal && !anexoValido(dados.anexos.nota_fiscal)) {
      erros.nota_fiscal = "A nota fiscal precisa ser imagem ou PDF de até 3 MB.";
    }
    if (dados.anexos?.comprovante_instalacao && !anexoValido(dados.anexos.comprovante_instalacao)) {
      erros.comprovante_instalacao = "O comprovante precisa ser imagem ou PDF de até 3 MB.";
    }
  }
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const agora = new Date().toISOString();
  const solicitacao = {
    id: (pedido.solicitacoes?.length ?? 0) + 1, // 1ª, 2ª... solicitação deste pedido
    motivo: dados.motivo,
    // Cópia dos itens marcados (nome e código), como o pedido faz com as peças
    itens: pedido.itens
      .filter((item) => dados.itens.includes(item.peca_id))
      .map(({ peca_id, nome, codigo, quantidade }) => ({ peca_id, nome, codigo, quantidade })),
    descricao: String(dados.descricao ?? "").trim(),
    // Só a garantia guarda anexos (RN-06)
    anexos: dados.motivo === "defeito" ? dados.anexos : null,
    status: STATUS_SOLICITACAO.analise,
    aberta_em: agora,
    andamento: [{ status: STATUS_SOLICITACAO.analise, texto: "Solicitação aberta.", em: agora }],
  };

  // Lê o pedido de novo dentro da transação: outra aba pode ter aberto uma solicitação
  const transacao = db.transaction("pedidos", "readwrite");
  const atual = await transacao.store.get(pedido.id);
  if ((atual.solicitacoes?.length ?? 0) !== (pedido.solicitacoes?.length ?? 0)) {
    await transacao.done;
    return { ok: false, erros: { geral: "O pedido mudou. Recarregue a página e tente de novo." } };
  }
  await transacao.store.put({ ...atual, solicitacoes: [...(atual.solicitacoes ?? []), solicitacao] });
  await transacao.done;

  await avisarCliente(
    db,
    pedido,
    `Pedido ${pedido.numero}: recebemos sua solicitação`,
    `Recebemos sua solicitação de ${MOTIVOS[dados.motivo].toLowerCase()}. Vamos analisar e responder por e-mail.`
  );
  return { ok: true };
};

// ---------- Administrador ----------

// Todas as solicitações de todos os pedidos, da mais nova para a mais antiga
export const listarSolicitacoes = async (adminId) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return [];

  const [pedidos, usuarios] = await Promise.all([db.getAll("pedidos"), db.getAll("usuarios")]);
  const nomes = new Map(usuarios.map((usuario) => [usuario.id, usuario.nome]));

  // flatMap: cada pedido vira uma lista de solicitações, e as listas viram uma só
  return pedidos
    .flatMap((pedido) =>
      (pedido.solicitacoes ?? []).map((solicitacao) => ({
        ...solicitacao,
        anexos: undefined, // a lista não precisa dos arquivos (são grandes)
        pedido_id: pedido.id,
        pedido_numero: pedido.numero,
        cliente_nome: nomes.get(pedido.usuario_id) ?? "Cliente removido",
      }))
    )
    .sort((a, b) => b.aberta_em.localeCompare(a.aberta_em));
};

// Muda uma solicitação dentro de uma transação (mesma ideia do gestaoPedidos.js).
// "mudar" recebe a solicitação atual e devolve a nova, ou { erro }.
const alterarSolicitacao = async (db, pedidoId, solicitacaoId, mudar) => {
  const transacao = db.transaction("pedidos", "readwrite");
  const pedido = await transacao.store.get(Number(pedidoId));
  const atual = pedido?.solicitacoes?.find((s) => s.id === solicitacaoId);

  const nova = atual ? mudar(atual) : { erro: "Solicitação não encontrada." };
  if (nova.erro) {
    await transacao.done;
    return { ok: false, erro: nova.erro };
  }

  const solicitacoes = pedido.solicitacoes.map((s) => (s.id === solicitacaoId ? nova : s));
  await transacao.store.put({ ...pedido, solicitacoes });
  await transacao.done;
  return { ok: true, pedido, solicitacao: nova };
};

// Registra um passo no andamento que o cliente vê
const comAndamento = (solicitacao, status, texto, adminId) => {
  const em = new Date().toISOString();
  return {
    ...solicitacao,
    status,
    andamento: [...solicitacao.andamento, { status, texto, em, admin_id: adminId }],
  };
};

// Aprovar ou recusar. Na aprovação, o admin decide quem paga o frete (RN-04)
// e escreve as instruções; na recusa, o motivo é obrigatório.
export const analisarSolicitacao = async (adminId, pedidoId, solicitacaoId, decisao) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const { aprovar, fretePagoPor, resposta } = decisao;
  const texto = String(resposta ?? "").trim();
  if (aprovar && fretePagoPor !== "loja" && fretePagoPor !== "cliente") {
    return { ok: false, erro: "Escolha quem paga o frete da devolução." };
  }
  if (texto.length < 5) {
    return {
      ok: false,
      erro: aprovar
        ? "Escreva as instruções para o cliente (como e para onde enviar a peça)."
        : "Escreva o motivo da recusa: o cliente vai receber por e-mail.",
    };
  }

  const resultado = await alterarSolicitacao(db, pedidoId, solicitacaoId, (atual) => {
    if (atual.status !== STATUS_SOLICITACAO.analise) {
      return { erro: `Esta solicitação já foi analisada (${atual.status}).` };
    }
    const status = aprovar ? STATUS_SOLICITACAO.aprovada : STATUS_SOLICITACAO.recusada;
    return {
      ...comAndamento(atual, status, texto, adminId),
      frete_pago_por: aprovar ? fretePagoPor : null,
      resposta: texto,
      analisada_em: new Date().toISOString(),
    };
  });
  if (!resultado.ok) return resultado;

  const { pedido } = resultado;
  const frete = fretePagoPor === "loja" ? "O frete da devolução é por nossa conta." : "O frete da devolução fica por sua conta.";
  await avisarCliente(
    db,
    pedido,
    `Pedido ${pedido.numero}: solicitação ${aprovar ? "aprovada" : "recusada"}`,
    aprovar ? `Sua solicitação foi aprovada. ${frete} ${texto}` : `Sua solicitação foi recusada. Motivo: ${texto}`
  );
  return { ok: true };
};

// Concluir: a loja recebeu a peça e fez a troca ou o reembolso
export const concluirSolicitacao = async (adminId, pedidoId, solicitacaoId, resposta) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return ERRO_ACESSO;

  const texto = String(resposta ?? "").trim();
  if (texto.length < 5) {
    return { ok: false, erro: "Explique o que foi feito (ex.: reembolso de R$ 129,90 ou peça trocada)." };
  }

  const resultado = await alterarSolicitacao(db, pedidoId, solicitacaoId, (atual) => {
    if (atual.status !== STATUS_SOLICITACAO.aprovada) {
      return { erro: "Só uma solicitação aprovada pode ser concluída." };
    }
    return { ...comAndamento(atual, STATUS_SOLICITACAO.concluida, texto, adminId), concluida_em: new Date().toISOString() };
  });
  if (!resultado.ok) return resultado;

  await avisarCliente(
    db,
    resultado.pedido,
    `Pedido ${resultado.pedido.numero}: solicitação concluída`,
    `Sua solicitação foi concluída. ${texto}`
  );
  return { ok: true };
};

