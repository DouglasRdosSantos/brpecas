// database/usuarios.js
// Cadastro, login e senha de clientes (RF01, RF02) e do administrador (RF03).
//
// ATENÇÃO: num sistema real, TUDO isto roda no servidor. No navegador, qualquer
// pessoa pode abrir o DevTools e mexer no banco. Aqui é uma simulação para
// mostrar as regras funcionando enquanto o projeto não tem servidor.
import { conectarDB } from "./db";
import { ERRO_ACESSO, ehAdmin } from "./acesso";
import { enviarEmail } from "./emails";
import { calcularHash, conferirSenha, criarSenha, gerarCodigo, gerarToken } from "../utils/senha";
import {
  TAMANHO_MINIMO_SENHA,
  limparDocumento,
  senhaForte,
  somenteDigitos,
  validarCadastro,
} from "../utils/validacoes";

const TABELA = "usuarios";
const UMA_HORA = 60 * 60 * 1000;
const CINCO_MINUTOS = 5 * 60 * 1000;
const MAX_TENTATIVAS = 5; // RNF03

const ERRO_LOGIN_CLIENTE = "E-mail ou senha inválidos.";
const ERRO_LOGIN_ADMIN = "Usuário ou senha inválidos.";
const ERRO_BLOQUEADO =
  "Conta bloqueada após 5 tentativas incorretas. Enviamos um link de desbloqueio para o e-mail do administrador.";

// ---------- Funções de apoio ----------

const normalizarEmail = (email) => String(email ?? "").trim().toLowerCase();

// Só o que pode ir para a sessão (nada de hash, token ou código)
const dadosPublicos = (usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  email: usuario.email,
  perfil: usuario.perfil,
  foto: usuario.foto ?? null, // RF04: foto do menu (imagem pequena, em texto "data:image/...")
});

// TODA gravação de usuário passa por aqui: muda o registro lendo DE NOVO dentro de uma transação.
// Por quê? O mesmo registro guarda carrinho, endereços, foto, cartões, senha e tentativas
// de login. Se duas abas lessem o usuário e gravassem a cópia delas, a segunda apagaria a
// mudança da primeira (ex.: salvar o carrinho apagaria um cartão salvo na outra aba).
// mudar(usuario) devolve { novo, ...outros } para gravar, ou { erro } para desistir.
// Atenção: "mudar" não pode ter await (a transação fecha sozinha se ficar esperando).
// Por isso, o que demora (calcular o hash da senha, gerar o token) é feito ANTES.
export const mudarUsuario = async (usuarioId, mudar) => {
  const db = await conectarDB();
  const transacao = db.transaction(TABELA, "readwrite");
  const usuario = await transacao.store.get(usuarioId);
  if (!usuario) {
    await transacao.done;
    return { ok: false, erro: "Conta não encontrada. Entre de novo." };
  }

  const { novo, erro, ...outros } = mudar(usuario);
  if (erro) {
    await transacao.done;
    return { ok: false, erro };
  }

  await transacao.store.put(novo);
  await transacao.done;
  return { ok: true, ...outros };
};

const buscarPorEmail = async (email) => {
  const db = await conectarDB();
  return await db.getFromIndex(TABELA, "email", normalizarEmail(email));
};

// Procura o usuário dono de um link (token) enviado por e-mail
const buscarPorToken = async (campo, token) => {
  if (!token) return undefined;
  const db = await conectarDB();
  const usuarios = await db.getAll(TABELA);
  return usuarios.find((usuario) => usuario[campo] === token);
};

// Quando o e-mail não existe, fazemos a conta do hash mesmo assim.
// Sem isso, a resposta viria mais rápida e entregaria que o e-mail não está cadastrado.
const gastarTempoDoHash = (senha) => calcularHash(senha, "00".repeat(16));

const enviarEmailVerificacao = (usuario) =>
  enviarEmail({
    para: usuario.email,
    assunto: "Confirme seu e-mail na BR Peças",
    texto: `Olá, ${usuario.nome}! Falta pouco: clique no link abaixo para ativar sua conta.`,
    link: `/verificar-email/${usuario.token_verificacao}`,
    textoLink: "Confirmar meu e-mail",
  });

// ---------- RF01: cadastro de cliente ----------

// A tela já validou, mas conferimos tudo de novo aqui (maioridade, CPF/CNPJ, senha forte,
// aceite dos termos): quem souber mexer no navegador consegue pular a validação da tela.
// Depois conferimos o que só o banco sabe: e-mail e documento repetidos.
export const cadastrarCliente = async (dados) => {
  const errosDeFormato = validarCadastro(dados);
  if (Object.keys(errosDeFormato).length > 0) return { ok: false, erros: errosDeFormato };

  const db = await conectarDB();
  const email = normalizarEmail(dados.email);
  const documento = limparDocumento(dados.documento);

  const erros = {};
  if (await db.getFromIndex(TABELA, "email", email)) {
    erros.email = "Este e-mail já está cadastrado.";
  }
  if (await db.getFromIndex(TABELA, "documento", documento)) {
    erros.documento = `Este ${dados.tipo_documento} já está cadastrado.`;
  }
  if (Object.keys(erros).length > 0) return { ok: false, erros };

  const usuario = {
    perfil: "cliente",
    tipo_documento: dados.tipo_documento, // "CPF" ou "CNPJ"
    nome: dados.nome.trim(),
    documento,
    email,
    celular: somenteDigitos(dados.celular),
    data_nascimento: dados.data_nascimento,
    ...(await criarSenha(dados.senha)), // senha_salt e senha_hash
    verificado: false, // só entra depois de confirmar o e-mail
    token_verificacao: gerarToken(),
    aceite_termos_em: new Date().toISOString(), // RNF04: registro do aceite (LGPD)
    criado_em: new Date().toISOString(),
  };

  usuario.id = await db.add(TABELA, usuario);
  await enviarEmailVerificacao(usuario);
  return { ok: true, email };
};

// "Reenviar e-mail": gera um link novo (o antigo deixa de valer)
export const reenviarVerificacao = async (email) => {
  const usuario = await buscarPorEmail(email);
  if (!usuario || usuario.verificado) return;

  const token = gerarToken();
  const resultado = await mudarUsuario(usuario.id, (atual) =>
    // Pode ter confirmado em outra aba nesse meio-tempo: aí não precisa de link novo
    atual.verificado ? { erro: "Conta já confirmada." } : { novo: { ...atual, token_verificacao: token } }
  );
  if (resultado.ok) await enviarEmailVerificacao({ ...usuario, token_verificacao: token });
};

// Link do e-mail de confirmação. Abrir o link duas vezes não dá erro:
// a conta continua confirmada.
export const verificarEmail = async (token) => {
  const usuario = await buscarPorToken("token_verificacao", token);
  if (!usuario) return false;

  if (!usuario.verificado) {
    await mudarUsuario(usuario.id, (atual) => ({ novo: { ...atual, verificado: true } }));
  }
  return true;
};

// ---------- RF02: login do cliente ----------

export const entrarCliente = async (email, senha) => {
  const usuario = await buscarPorEmail(email);

  if (!usuario || usuario.perfil !== "cliente") {
    await gastarTempoDoHash(senha);
    return { ok: false, erro: ERRO_LOGIN_CLIENTE };
  }

  // A mesma mensagem para e-mail errado e senha errada: não dizemos qual campo errou
  if (!(await conferirSenha(senha, usuario))) {
    return { ok: false, erro: ERRO_LOGIN_CLIENTE };
  }

  // Só avisamos da conta não confirmada DEPOIS da senha certa
  if (!usuario.verificado) {
    return {
      ok: false,
      naoVerificado: true,
      erro: "Sua conta ainda não foi ativada. Clique no link que enviamos para o seu e-mail.",
    };
  }

  return { ok: true, usuario: dadosPublicos(usuario) };
};

// ---------- Esqueci minha senha (cliente e administrador) ----------

// Responde sempre do mesmo jeito, exista ou não o e-mail (não entrega quem é cliente)
export const pedirRedefinicao = async (email) => {
  const usuario = await buscarPorEmail(email);
  if (!usuario) return;

  const token = gerarToken();
  const resultado = await mudarUsuario(usuario.id, (atual) => ({
    novo: { ...atual, token_redefinicao: token, redefinicao_expira_em: Date.now() + UMA_HORA },
  }));
  if (!resultado.ok) return;

  await enviarEmail({
    para: usuario.email,
    assunto: "Redefinição de senha",
    texto:
      "Recebemos um pedido para trocar a sua senha. O link abaixo vale por 1 hora. " +
      "Se não foi você, ignore este e-mail: sua senha continua a mesma.",
    link: `/redefinir-senha/${token}`,
    textoLink: "Criar uma nova senha",
  });
};

const buscarRedefinicaoValida = async (token) => {
  const usuario = await buscarPorToken("token_redefinicao", token);
  if (!usuario || Date.now() > usuario.redefinicao_expira_em) return null;
  return usuario;
};

// Para a página saber, antes do formulário, se o link vale e qual regra de senha usar
export const consultarRedefinicao = async (token) => {
  const usuario = await buscarRedefinicaoValida(token);
  return usuario ? { perfil: usuario.perfil } : null;
};

export const redefinirSenha = async (token, novaSenha) => {
  const usuario = await buscarRedefinicaoValida(token);
  if (!usuario) return { ok: false, erro: "Este link é inválido ou já expirou." };

  if (!senhaForte(novaSenha, TAMANHO_MINIMO_SENHA[usuario.perfil])) {
    return { ok: false, erro: "A senha não cumpre as regras de segurança." };
  }

  // O hash demora (é de propósito, veja utils/senha.js): fica pronto ANTES da transação
  const senhaNova = await criarSenha(novaSenha);
  return mudarUsuario(usuario.id, (atual) => {
    // Confere de novo: o mesmo link pode ter sido usado em outra aba enquanto o hash era feito
    if (atual.token_redefinicao !== token) return { erro: "Este link é inválido ou já expirou." };
    return {
      // O link só pode ser usado uma vez: o token é apagado junto com a troca da senha
      novo: { ...atual, ...senhaNova, token_redefinicao: null, redefinicao_expira_em: null },
      perfil: atual.perfil,
    };
  });
};

// ---------- RF03: login do administrador (duas etapas) ----------

// Aceita o nome de usuário ("admin") ou o e-mail
const buscarAdmin = async (login) => {
  const db = await conectarDB();
  const texto = String(login ?? "").trim().toLowerCase();
  const indice = texto.includes("@") ? "email" : "usuario";
  const usuario = await db.getFromIndex(TABELA, indice, texto);
  return usuario?.perfil === "admin" ? usuario : null;
};

// RNF03: conta a tentativa errada; na 5ª seguida, bloqueia e manda o link de desbloqueio.
// Devolve true se a conta está bloqueada.
// A conta é feita DENTRO da transação: duas tentativas erradas ao mesmo tempo (duas abas)
// contam como duas, e não como uma só.
const registrarFalha = async (adminId) => {
  const tokenDesbloqueio = gerarToken();
  const resultado = await mudarUsuario(adminId, (atual) => {
    const tentativas = (atual.tentativas_falhas ?? 0) + 1;
    // "!atual.bloqueado": se outra aba já bloqueou, não manda o e-mail de novo
    const bloquearAgora = tentativas >= MAX_TENTATIVAS && !atual.bloqueado;
    const novo = { ...atual, tentativas_falhas: tentativas };
    if (bloquearAgora) {
      novo.bloqueado = true;
      novo.codigo_2fa = null;
      novo.token_desbloqueio = tokenDesbloqueio;
    }
    return { novo, bloquearAgora, bloqueado: Boolean(novo.bloqueado), email: atual.email };
  });

  if (resultado.bloquearAgora) {
    await enviarEmail({
      para: resultado.email,
      assunto: "Conta de administrador bloqueada",
      texto:
        "Sua conta foi bloqueada depois de 5 tentativas de acesso incorretas seguidas. " +
        "Se foi você, use o link abaixo para desbloquear.",
      link: `/desbloquear/${tokenDesbloqueio}`,
      textoLink: "Desbloquear minha conta",
    });
  }
  return Boolean(resultado.bloqueado);
};

// 1ª etapa: usuário e senha. Se estiverem certos, envia o código da 2ª etapa.
export const entrarAdmin = async (login, senha) => {
  const admin = await buscarAdmin(login);

  if (!admin) {
    await gastarTempoDoHash(senha);
    return { ok: false, erro: ERRO_LOGIN_ADMIN };
  }
  if (admin.bloqueado) return { ok: false, erro: ERRO_BLOQUEADO };

  if (!(await conferirSenha(senha, admin))) {
    const bloqueou = await registrarFalha(admin.id);
    return { ok: false, erro: bloqueou ? ERRO_BLOQUEADO : ERRO_LOGIN_ADMIN };
  }

  // RNF02: segunda etapa. Código de 6 números, válido por 5 minutos.
  // Um código novo substitui o anterior (o antigo deixa de valer).
  const codigo = gerarCodigo();
  await mudarUsuario(admin.id, (atual) => ({
    novo: { ...atual, codigo_2fa: codigo, codigo_2fa_expira_em: Date.now() + CINCO_MINUTOS },
  }));

  await enviarEmail({
    para: admin.email,
    assunto: "Seu código de acesso ao painel",
    texto: "Use o código abaixo para terminar de entrar. Ele vale por 5 minutos.",
    codigo,
  });

  return { ok: true, adminId: admin.id };
};

// 2ª etapa: o código que chegou por e-mail
export const confirmarCodigoAdmin = async (adminId, codigo) => {
  const db = await conectarDB();
  const admin = await db.get(TABELA, adminId);

  if (!admin || admin.perfil !== "admin") {
    return { ok: false, voltar: true, erro: "Entre de novo com usuário e senha." };
  }
  if (admin.bloqueado) return { ok: false, voltar: true, erro: ERRO_BLOQUEADO };
  if (!admin.codigo_2fa || Date.now() > admin.codigo_2fa_expira_em) {
    return { ok: false, voltar: true, erro: "O código expirou. Entre de novo com usuário e senha." };
  }

  // Código errado também conta como tentativa (senão daria para chutar os 6 números)
  if (String(codigo).trim() !== admin.codigo_2fa) {
    const bloqueou = await registrarFalha(admin.id);
    return bloqueou
      ? { ok: false, voltar: true, erro: ERRO_BLOQUEADO }
      : { ok: false, erro: "Código incorreto. Confira o e-mail e tente de novo." };
  }

  // Deu tudo certo: zera as tentativas e apaga o código (ele só vale uma vez).
  // Confere de novo dentro da transação: se o código já foi usado (ou trocado) em outra aba,
  // ele não vale mais.
  const resultado = await mudarUsuario(admin.id, (atual) =>
    atual.codigo_2fa !== admin.codigo_2fa || atual.bloqueado
      ? { erro: "Entre de novo com usuário e senha." }
      : { novo: { ...atual, tentativas_falhas: 0, codigo_2fa: null, codigo_2fa_expira_em: null } }
  );
  if (!resultado.ok) return { ok: false, voltar: true, erro: resultado.erro };
  return { ok: true, usuario: dadosPublicos(admin) };
};

// ---------- Endereços de entrega (RF07) ----------

export const listarEnderecos = async (usuarioId) => {
  const db = await conectarDB();
  const usuario = await db.get(TABELA, usuarioId);
  return usuario?.enderecos ?? [];
};

// Guarda um endereço novo na conta e devolve ele com o id
export const adicionarEndereco = async (usuarioId, endereco) => {
  // randomUUID cria um id único, como "3b241101-e2bb-4255-8caf-4136c566a962"
  const enderecoNovo = { ...endereco, id: crypto.randomUUID() };
  const resultado = await mudarUsuario(usuarioId, (usuario) => ({
    novo: { ...usuario, enderecos: [...(usuario.enderecos ?? []), enderecoNovo] },
  }));
  if (!resultado.ok) throw new Error(resultado.erro);
  return enderecoNovo;
};

// ---------- Foto do usuário (RF04) ----------

// foto: imagem já reduzida pela tela (texto "data:image/jpeg;base64,...") ou null para remover.
// A imagem é pequena (160 × 160), então cabe no banco e na sessão sem pesar.
export const salvarFotoUsuario = async (usuarioId, foto) => {
  // Só aceitamos imagem: impede gravar qualquer texto no lugar da foto
  if (foto !== null && !String(foto).startsWith("data:image/")) {
    return { ok: false, erro: "O arquivo escolhido não é uma imagem." };
  }
  return mudarUsuario(usuarioId, (usuario) => ({ novo: { ...usuario, foto } }));
};

// ---------- Carrinho salvo na conta (RF06) ----------

export const buscarCarrinhoDoUsuario = async (usuarioId) => {
  const db = await conectarDB();
  const usuario = await db.get(TABELA, usuarioId);
  return usuario?.carrinho ?? [];
};

export const salvarCarrinhoDoUsuario = async (usuarioId, itens) => {
  await mudarUsuario(usuarioId, (usuario) => ({ novo: { ...usuario, carrinho: itens } }));
};

// ---------- RNF03: desbloqueio do administrador ----------

// Volta a conta ao normal: sem bloqueio, sem tentativas e sem link ou código pendente
const desbloqueado = (admin) => ({
  ...admin,
  bloqueado: false,
  tentativas_falhas: 0,
  token_desbloqueio: null, // o link do e-mail vale uma vez só
  codigo_2fa: null,
  codigo_2fa_expira_em: null,
});

// Link do e-mail de desbloqueio
export const desbloquearAdmin = async (token) => {
  const admin = await buscarPorToken("token_desbloqueio", token);
  if (!admin) return false;

  // O token é conferido de novo dentro da transação: o link vale uma vez só
  const resultado = await mudarUsuario(admin.id, (atual) =>
    atual.token_desbloqueio === token ? { novo: desbloqueado(atual) } : { erro: "Link já usado." }
  );
  return resultado.ok;
};

// Lista dos administradores para o painel (sem senha, token ou código)
export const listarAdmins = async (adminId) => {
  const db = await conectarDB();
  if (!(await ehAdmin(db, adminId))) return [];
  const usuarios = await db.getAll(TABELA);
  return usuarios
    .filter((usuario) => usuario.perfil === "admin")
    .map((admin) => ({
      id: admin.id,
      nome: admin.nome,
      usuario: admin.usuario,
      email: admin.email,
      bloqueado: Boolean(admin.bloqueado),
      tentativas_falhas: admin.tentativas_falhas ?? 0,
    }));
};

// Desbloqueio feito por OUTRO administrador, pelo painel
export const desbloquearPeloPainel = async (adminId, alvoId) => {
  const db = await conectarDB();
  const quemDesbloqueia = await db.get(TABELA, adminId);
  if (quemDesbloqueia?.perfil !== "admin") return ERRO_ACESSO;
  // Quem está bloqueado não consegue entrar, então isso nunca deveria acontecer.
  // Mesmo assim conferimos: um admin não desbloqueia a si mesmo.
  if (adminId === alvoId) return { ok: false, erro: "Peça para outro administrador desbloquear a sua conta." };

  const resultado = await mudarUsuario(alvoId, (alvo) => {
    if (alvo.perfil !== "admin") return { erro: "Administrador não encontrado." };
    if (!alvo.bloqueado) return { erro: `A conta de ${alvo.nome} já está desbloqueada.` };
    return { novo: desbloqueado(alvo), alvo };
  });
  if (!resultado.ok) return resultado;

  await enviarEmail({
    para: resultado.alvo.email,
    assunto: "Sua conta de administrador foi desbloqueada",
    texto: `${quemDesbloqueia.nome} desbloqueou a sua conta pelo painel. Se você não pediu isso, avise a equipe.`,
  });
  return { ok: true };
};
