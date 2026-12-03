// Administrador que já vem cadastrado no banco (não existe tela para criar o primeiro admin).
//
//   Usuário: admin   (ou o e-mail admin@brpecas.local)
//   Senha:   BRPecas@Admin2026
//
// O banco guarda só o HASH da senha (veja utils/senha.js), nunca o texto.
// Num sistema de verdade, esta senha seria trocada no primeiro acesso
// e nunca ficaria escrita no código.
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

export default adminInicial;
