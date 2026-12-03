// Senhas guardadas com HASH (RNF01): o banco nunca guarda a senha em texto.
//
// Como funciona: a senha passa por uma conta de "mão única" (PBKDF2), que gera
// um código (hash). Para conferir o login, fazemos a mesma conta com a senha
// digitada e comparamos os códigos. Não existe conta para voltar do hash à senha.
//
// O "salt" é um valor aleatório diferente para cada usuário: assim, duas pessoas
// com a mesma senha ficam com hashes diferentes.
//
// A conta é repetida 600 mil vezes de propósito: deixa o login um pouco mais lento
// para uma pessoa (quase nada), mas muito mais lento para quem tenta adivinhar
// milhões de senhas. É o número recomendado pela OWASP para PBKDF2 com SHA-256.
//
// IMPORTANTE: num sistema real, essa conta é feita no SERVIDOR. Aqui ela roda no
// navegador porque o projeto ainda não tem servidor.

const ITERACOES = 600000;

// Bytes <-> texto em hexadecimal ("a3f0..."), para poder guardar no banco
const paraHex = (bytes) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const deHex = (hex) => new Uint8Array(hex.match(/../g).map((par) => parseInt(par, 16)));

// Texto aleatório e difícil de adivinhar (usado nos links de e-mail e no salt)
export const gerarToken = (quantidadeBytes = 16) =>
  paraHex(crypto.getRandomValues(new Uint8Array(quantidadeBytes)));

// Código de 6 números para a verificação em duas etapas
export const gerarCodigo = () =>
  String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");

export const calcularHash = async (senha, saltHex) => {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(senha),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: deHex(saltHex), iterations: ITERACOES },
    chave,
    256
  );
  return paraHex(bits);
};

// Para cadastrar ou trocar a senha: devolve os campos que vão para o banco
export const criarSenha = async (senha) => {
  const salt = gerarToken(16);
  return { senha_salt: salt, senha_hash: await calcularHash(senha, salt) };
};

// Para o login: a senha digitada gera o mesmo hash que está no banco?
export const conferirSenha = async (senha, usuario) =>
  (await calcularHash(senha, usuario.senha_salt)) === usuario.senha_hash;
