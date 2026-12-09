// Administradores que já vêm cadastrados no banco (não existe tela para criar admin).
//
//   Administrador:  usuário admin    (ou admin@brpecas.local)    senha BRPecas@Admin2026
//   Suporte:        usuário suporte  (ou suporte@brpecas.local)  senha BRPecas@Suporte2026
//
// São dois porque o RNF03 pede que um administrador bloqueado possa ser
// desbloqueado por OUTRO administrador, pelo painel.
//
// O banco guarda só o HASH da senha (veja utils/senha.js), nunca o texto.
// Num sistema de verdade, estas senhas seriam trocadas no primeiro acesso
// e nunca ficariam escritas no código.
const adminInicial = {
  perfil: "admin",
  nome: "Administrador",
  usuario: "admin",
  email: "admin@brpecas.local",
  senha_salt: "ead2787497b6ddb53f6f21a9cf0a1d6e",
  senha_hash: "008da56ae427acfce50662e30ccaf2ffc6370c7dd758409b9b455e336c2d5ec2",
  verificado: true,
  tentativas_falhas: 0,
  bloqueado: false,
  criado_em: "2026-12-02T00:00:00.000Z",
};

export const adminSuporte = {
  perfil: "admin",
  nome: "Suporte",
  usuario: "suporte",
  email: "suporte@brpecas.local",
  senha_salt: "eea82e7be6469474921d04d382d0b2eb",
  senha_hash: "d8b8a546630fc0b6db53736f5fd8cc03f3a285869ae58087ab78116f6a92e129",
  verificado: true,
  tentativas_falhas: 0,
  bloqueado: false,
  criado_em: "2026-12-08T00:00:00.000Z",
};

export default adminInicial;
