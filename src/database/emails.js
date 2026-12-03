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

// Do mais novo para o mais antigo
export const listarEmails = async () => {
  const db = await conectarDB();
  const emails = await db.getAll(TABELA);
  return emails.reverse();
};
