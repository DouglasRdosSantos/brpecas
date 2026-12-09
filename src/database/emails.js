// database/emails.js
// SIMULAÇÃO de envio de e-mail. O projeto não tem servidor, então os e-mails
// que o sistema "envia" ficam guardados aqui e aparecem na página /emails.
// Num sistema real, esta função chamaria um serviço de e-mail transacional.
import { conectarDB } from "./db";

const TABELA = "emails";

// link: caminho dentro do site (ex.: "/verificar-email/abc123")
// codigo: código de verificação (ex.: "482913"), quando houver
export const enviarEmail = async ({ para, assunto, texto, link = null, textoLink = null, codigo = null }) => {
  const db = await conectarDB();
  return await db.add(TABELA, {
    para,
    assunto,
    texto,
    link,
    textoLink,
    codigo,
    enviado_em: new Date().toISOString(),
  });
};

// E-mail para o cliente dono de um pedido, sempre com o link "Ver o pedido".
// Todos os avisos sobre pedidos passam por aqui: pedido criado, pagamento aprovado,
// cancelamento, mudanças feitas pela loja (RF13) e devoluções (RF15).
// Recebe o banco já aberto (quem chama já está usando ele).
// Se o cliente não existir mais, não envia nada.
export const avisarClienteDoPedido = async (db, pedido, assunto, texto) => {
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

// Do mais novo para o mais antigo
export const listarEmails = async () => {
  const db = await conectarDB();
  const emails = await db.getAll(TABELA);
  return emails.reverse();
};
