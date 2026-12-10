// Testes de integração: cadastro e login de cliente e administrador (RF01 a RF03, RNF01 a RNF03).
// Roda o mesmo código da loja, com o banco na memória (fake-indexeddb).
// Estes testes demoram alguns segundos: a senha usa PBKDF2 com 600 mil repetições (RNF01).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_ID, SUPORTE_ID, comecarBancoNovo } from "../test/bancoDeTeste";

vi.mock("../services/apiPecas", () => ({ buscarPecasFornecedor: vi.fn(async () => null) }));

const SENHA_ADMIN = "BRPecas@Admin2026";
const SENHA_SUPORTE = "BRPecas@Suporte2026";
const BLOQUEADO =
  "Conta bloqueada após 5 tentativas incorretas. Enviamos um link de desbloqueio para o e-mail do administrador.";

let db;
let usuarios;
let emails;

beforeEach(async () => {
  comecarBancoNovo();
  db = await import("./db");
  usuarios = await import("./usuarios");
  emails = await import("./emails");
});

const cadastro = {
  tipo_documento: "CPF",
  nome: "Maria da Silva",
  documento: "529.982.247-25",
  email: "Maria@Exemplo.com",
  celular: "(11) 98765-4321",
  data_nascimento: "1990-05-10",
  senha: "Abcdef1!",
  confirmacao: "Abcdef1!",
  aceite: true,
};

// O último e-mail "enviado" com este assunto (a caixa simulada da página /emails)
const ultimoEmail = async (assunto) =>
  (await emails.listarEmails()).filter((email) => email.assunto === assunto).at(-1);

const buscarUsuario = async (id) => (await db.conectarDB()).get("usuarios", id);

describe("RF01: cadastro de cliente", () => {
  it("grava o cliente com a senha em hash, nunca em texto (RNF01)", async () => {
    const resultado = await usuarios.cadastrarCliente(cadastro);
    expect(resultado).toEqual({ ok: true, email: "maria@exemplo.com" });

    const banco = await db.conectarDB();
    const cliente = await banco.getFromIndex("usuarios", "email", "maria@exemplo.com");
    expect(cliente.senha).toBeUndefined();
    expect(cliente.senha_hash).toHaveLength(64);
    expect(cliente.documento).toBe("52998224725");
    expect(cliente.verificado).toBe(false);
    expect(cliente.aceite_termos_em).toBeDefined(); // RNF04 (LGPD)
  });

  it("envia o e-mail de confirmação", async () => {
    await usuarios.cadastrarCliente(cadastro);
    const email = await ultimoEmail("Confirme seu e-mail na BR Peças");
    expect(email.para).toBe("maria@exemplo.com");
    expect(email.link).toMatch(/^\/verificar-email\//);
  });

  it("e-mail e CPF repetidos são recusados", async () => {
    await usuarios.cadastrarCliente(cadastro);
    const repetido = await usuarios.cadastrarCliente(cadastro);
    expect(repetido.erros.email).toBe("Este e-mail já está cadastrado.");
    expect(repetido.erros.documento).toBe("Este CPF já está cadastrado.");
  });

  it("RN-01: o banco confere a maioridade de novo (a tela pode ser enganada)", async () => {
    const menor = await usuarios.cadastrarCliente({ ...cadastro, data_nascimento: "2015-01-01" });
    expect(menor.ok).toBe(false);
    expect(menor.erros.data_nascimento).toBeDefined();
  });
});

describe("RF02: login do cliente", () => {
  it("antes de confirmar o e-mail, não entra", async () => {
    await usuarios.cadastrarCliente(cadastro);
    const resultado = await usuarios.entrarCliente("maria@exemplo.com", "Abcdef1!");
    expect(resultado.naoVerificado).toBe(true);
  });

  it("depois do link de confirmação, entra, e a sessão não leva o hash da senha", async () => {
    await usuarios.cadastrarCliente(cadastro);
    const { link } = await ultimoEmail("Confirme seu e-mail na BR Peças");
    expect(await usuarios.verificarEmail(link.split("/").at(-1))).toBe(true);

    const resultado = await usuarios.entrarCliente("MARIA@exemplo.com", "Abcdef1!");
    expect(resultado.ok).toBe(true);
    expect(resultado.usuario.senha_hash).toBeUndefined();
  });

  it("senha errada e e-mail inexistente dão a mesma mensagem", async () => {
    await usuarios.cadastrarCliente(cadastro);
    const senhaErrada = await usuarios.entrarCliente("maria@exemplo.com", "Errada1!");
    const semConta = await usuarios.entrarCliente("ninguem@exemplo.com", "Errada1!");
    expect(senhaErrada.erro).toBe("E-mail ou senha inválidos.");
    expect(semConta.erro).toBe(senhaErrada.erro);
  });
});

describe("RF03 e RNF02: login do administrador em duas etapas", () => {
  it("senha certa envia o código de 6 números; o código certo entra", async () => {
    const etapa1 = await usuarios.entrarAdmin("admin", SENHA_ADMIN);
    expect(etapa1).toEqual({ ok: true, adminId: ADMIN_ID });

    const { codigo } = await ultimoEmail("Seu código de acesso ao painel");
    expect(codigo).toMatch(/^\d{6}$/);

    const etapa2 = await usuarios.confirmarCodigoAdmin(ADMIN_ID, codigo);
    expect(etapa2.ok).toBe(true);
    expect(etapa2.usuario.perfil).toBe("admin");
  });

  it("o código só vale uma vez", async () => {
    await usuarios.entrarAdmin("admin@brpecas.local", SENHA_ADMIN);
    const { codigo } = await ultimoEmail("Seu código de acesso ao painel");
    await usuarios.confirmarCodigoAdmin(ADMIN_ID, codigo);

    const deNovo = await usuarios.confirmarCodigoAdmin(ADMIN_ID, codigo);
    expect(deNovo.ok).toBe(false);
  });

  it("código errado não entra", async () => {
    await usuarios.entrarAdmin("admin", SENHA_ADMIN);
    const resultado = await usuarios.confirmarCodigoAdmin(ADMIN_ID, "000000x");
    expect(resultado.erro).toBe("Código incorreto. Confira o e-mail e tente de novo.");
  });
});

describe("RNF03: bloqueio após 5 tentativas erradas", () => {
  const errarCincoVezes = async () => {
    const respostas = [];
    for (let i = 0; i < 5; i++) respostas.push(await usuarios.entrarAdmin("suporte", "SenhaErrada@123"));
    return respostas;
  };

  it("da 1ª à 4ª tentativa avisa senha inválida; na 5ª, bloqueia", async () => {
    const respostas = await errarCincoVezes();
    expect(respostas[3].erro).toBe("Usuário ou senha inválidos.");
    expect(respostas[4].erro).toBe(BLOQUEADO);
    expect((await buscarUsuario(SUPORTE_ID)).bloqueado).toBe(true);
  });

  it("bloqueado, nem a senha certa entra", async () => {
    await errarCincoVezes();
    const resultado = await usuarios.entrarAdmin("suporte", SENHA_SUPORTE);
    expect(resultado.erro).toBe(BLOQUEADO);
  });

  it("o link do e-mail desbloqueia, e só vale uma vez", async () => {
    await errarCincoVezes();
    const { link } = await ultimoEmail("Conta de administrador bloqueada");
    const token = link.split("/").at(-1);

    expect(await usuarios.desbloquearAdmin(token)).toBe(true);
    expect(await usuarios.desbloquearAdmin(token)).toBe(false);
    expect((await usuarios.entrarAdmin("suporte", SENHA_SUPORTE)).ok).toBe(true);
  });

  it("outro administrador desbloqueia pelo painel", async () => {
    await errarCincoVezes();
    const resultado = await usuarios.desbloquearPeloPainel(ADMIN_ID, SUPORTE_ID);
    expect(resultado.ok).toBe(true);

    const suporte = await buscarUsuario(SUPORTE_ID);
    expect(suporte.bloqueado).toBe(false);
    expect(suporte.tentativas_falhas).toBe(0);
  });
});
