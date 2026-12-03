import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoTexto from "../components/CampoTexto";
import CampoSenha from "../components/CampoSenha";
import MensagemErro from "../components/MensagemErro";
import { cadastrarCliente, reenviarVerificacao } from "../database/usuarios";
import {
  TAMANHO_MINIMO_SENHA,
  calcularIdade,
  regrasSenha,
  senhaForte,
  validarCelular,
  validarCNPJ,
  validarCPF,
  validarEmail,
} from "../utils/validacoes";

const VALORES_VAZIOS = {
  tipo_documento: "CPF",
  nome: "",
  documento: "",
  email: "",
  celular: "",
  data_nascimento: "",
  senha: "",
  confirmacao: "",
  aceite: false,
};

// Ordem dos campos na tela: usada para levar o foco ao PRIMEIRO campo com erro
const ORDEM_CAMPOS = [
  "nome",
  "documento",
  "email",
  "celular",
  "data_nascimento",
  "senha",
  "confirmacao",
  "aceite",
];

const validar = (dados) => {
  const erros = {};
  const ehEmpresa = dados.tipo_documento === "CNPJ";

  const nome = dados.nome.trim();
  if (ehEmpresa && nome.length < 3) erros.nome = "Informe a razão social.";
  // Nome completo = pelo menos nome e sobrenome (tem um espaço no meio)
  if (!ehEmpresa && !/\S+\s+\S+/.test(nome)) erros.nome = "Informe o nome completo (nome e sobrenome).";

  // RN-02: dígitos verificadores
  if (ehEmpresa && !validarCNPJ(dados.documento)) erros.documento = "CNPJ inválido. Confira os caracteres.";
  if (!ehEmpresa && !validarCPF(dados.documento)) erros.documento = "CPF inválido. Confira os números.";

  if (!validarEmail(dados.email)) erros.email = "Informe um e-mail válido, como nome@exemplo.com.";

  if (!validarCelular(dados.celular)) {
    erros.celular = "Informe o celular com DDD, como (11) 98765-4321.";
  }

  // RN-01: maioridade
  const idade = calcularIdade(dados.data_nascimento);
  if (Number.isNaN(idade)) {
    erros.data_nascimento = "Informe a data de nascimento.";
  } else if (idade < 0 || idade > 120) {
    erros.data_nascimento = "Confira a data de nascimento.";
  } else if (idade < 18) {
    erros.data_nascimento = ehEmpresa
      ? "O responsável pela empresa precisa ter 18 anos ou mais."
      : "É preciso ter 18 anos ou mais para se cadastrar.";
  }

  if (!senhaForte(dados.senha, TAMANHO_MINIMO_SENHA.cliente)) {
    erros.senha = "A senha ainda não cumpre todas as regras da lista.";
  }
  if (dados.confirmacao !== dados.senha || dados.confirmacao === "") {
    erros.confirmacao = "As duas senhas precisam ser iguais.";
  }

  if (!dados.aceite) {
    erros.aceite = "Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.";
  }

  return erros;
};

const Cadastro = () => {
  const [dados, setDados] = useState(VALORES_VAZIOS);
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [erroGeral, setErroGeral] = useState("");
  // Depois de cadastrar: o e-mail para onde mandamos o link de confirmação
  const [emailCadastrado, setEmailCadastrado] = useState("");
  const [mensagemReenvio, setMensagemReenvio] = useState("");
  const tituloConfirmacaoRef = useRef(null);

  const ehEmpresa = dados.tipo_documento === "CNPJ";

  // Quando a tela troca para "Confirme seu e-mail", o foco vai para o título dela
  useEffect(() => {
    if (emailCadastrado) tituloConfirmacaoRef.current?.focus();
  }, [emailCadastrado]);

  const alterarCampo = (evento) => {
    const { name, value, type, checked } = evento.target;
    setDados({ ...dados, [name]: type === "checkbox" ? checked : value });
  };

  const focarPrimeiroErro = (novosErros) => {
    const primeiro = ORDEM_CAMPOS.find((campo) => novosErros[campo]);
    if (primeiro) document.getElementById(`cad-${primeiro}`)?.focus();
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setErroGeral("");

    const novosErros = validar(dados);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      focarPrimeiroErro(novosErros);
      return;
    }

    setEnviando(true);
    try {
      const resultado = await cadastrarCliente(dados);
      if (resultado.ok) {
        setEmailCadastrado(resultado.email);
      } else {
        // E-mail ou documento já cadastrado
        setErros(resultado.erros);
        focarPrimeiroErro(resultado.erros);
      }
    } catch (erro) {
      console.error(erro);
      setErroGeral("Não foi possível criar a conta. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const reenviar = async () => {
    await reenviarVerificacao(emailCadastrado);
    setMensagemReenvio("Enviamos um novo link. O link anterior deixou de valer.");
  };

  // ---------- Tela depois do cadastro ----------
  if (emailCadastrado) {
    return (
      <section className="caixa-centro">
        <h1 ref={tituloConfirmacaoRef} tabIndex={-1}>
          Confirme seu e-mail
        </h1>
        <p>
          Enviamos um link de confirmação para <strong>{emailCadastrado}</strong>. Sua conta só fica
          ativa depois que você clicar nele.
        </p>
        <p className="aviso-simulacao">
          Simulação: este projeto não envia e-mails de verdade. Abra a página{" "}
          <Link to="/emails">E-mails enviados</Link> para clicar no link.
        </p>

        <div className="caixa-centro__botoes">
          <button type="button" className="botao botao--secundario" onClick={reenviar}>
            Reenviar e-mail
          </button>
          <Link to="/entrar" className="botao botao--primario">
            Ir para o login
          </Link>
        </div>
        <p role="status" className="caixa-centro__status">
          {mensagemReenvio}
        </p>
      </section>
    );
  }

  // ---------- Formulário ----------
  const temErros = Object.keys(erros).length > 0;

  return (
    <>
      <CabecalhoPagina titulo="Criar conta" subtitulo="Cadastre-se para comprar na BR Peças." />

      <form className="form-conta" onSubmit={enviar} noValidate>
        {temErros && (
          <p className="form-peca__alerta" role="alert">
            Corrija os campos destacados para criar a conta.
          </p>
        )}
        {erroGeral && <MensagemErro mensagem={erroGeral} />}

        <p className="form-peca__dica">Todos os campos são obrigatórios.</p>

        <fieldset className="opcoes">
          <legend>Tipo de conta</legend>
          <label className="opcao">
            <input
              type="radio"
              name="tipo_documento"
              value="CPF"
              checked={!ehEmpresa}
              onChange={alterarCampo}
            />
            Pessoa física (CPF)
          </label>
          <label className="opcao">
            <input
              type="radio"
              name="tipo_documento"
              value="CNPJ"
              checked={ehEmpresa}
              onChange={alterarCampo}
            />
            Empresa (CNPJ)
          </label>
        </fieldset>

        <CampoTexto
          id="cad-nome"
          rotulo={ehEmpresa ? "Razão social" : "Nome completo"}
          name="nome"
          autoComplete={ehEmpresa ? "organization" : "name"}
          value={dados.nome}
          onChange={alterarCampo}
          erro={erros.nome}
        />

        <CampoTexto
          id="cad-documento"
          rotulo={ehEmpresa ? "CNPJ" : "CPF"}
          name="documento"
          inputMode={ehEmpresa ? "text" : "numeric"}
          placeholder={ehEmpresa ? "00.000.000/0000-00" : "000.000.000-00"}
          dica={ehEmpresa ? "Aceita o CNPJ com letras (novo formato)." : undefined}
          value={dados.documento}
          onChange={alterarCampo}
          erro={erros.documento}
        />

        <CampoTexto
          id="cad-email"
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          value={dados.email}
          onChange={alterarCampo}
          erro={erros.email}
        />

        <CampoTexto
          id="cad-celular"
          rotulo="Celular com DDD"
          name="celular"
          type="tel"
          autoComplete="tel-national"
          placeholder="(11) 98765-4321"
          value={dados.celular}
          onChange={alterarCampo}
          erro={erros.celular}
        />

        <CampoTexto
          id="cad-data_nascimento"
          rotulo={ehEmpresa ? "Data de nascimento do responsável" : "Data de nascimento"}
          name="data_nascimento"
          type="date"
          autoComplete={ehEmpresa ? "off" : "bday"}
          dica="É preciso ter 18 anos ou mais."
          value={dados.data_nascimento}
          onChange={alterarCampo}
          erro={erros.data_nascimento}
        />

        <CampoSenha
          id="cad-senha"
          rotulo="Senha"
          name="senha"
          autoComplete="new-password"
          value={dados.senha}
          onChange={alterarCampo}
          regras={regrasSenha(dados.senha, TAMANHO_MINIMO_SENHA.cliente)}
          erro={erros.senha}
        />

        <CampoSenha
          id="cad-confirmacao"
          rotulo="Confirme a senha"
          name="confirmacao"
          autoComplete="new-password"
          value={dados.confirmacao}
          onChange={alterarCampo}
          erro={erros.confirmacao}
        />

        <div className="campo">
          <div className="campo--checkbox">
            <input
              id="cad-aceite"
              name="aceite"
              type="checkbox"
              checked={dados.aceite}
              onChange={alterarCampo}
              aria-invalid={erros.aceite ? true : undefined}
              aria-describedby={erros.aceite ? "cad-aceite-erro" : undefined}
            />
            <label htmlFor="cad-aceite">
              Li e aceito os{" "}
              <Link to="/termos" target="_blank">
                Termos de Uso e a Política de Privacidade
                <span className="sr-only"> (abre em nova aba)</span>
              </Link>
              .
            </label>
          </div>
          {erros.aceite && (
            <p id="cad-aceite-erro" className="campo__erro">
              {erros.aceite}
            </p>
          )}
        </div>

        <button type="submit" className="botao botao--destaque" disabled={enviando}>
          {enviando ? "Criando conta..." : "Criar conta"}
        </button>

        <p>
          Já tem conta? <Link to="/entrar">Entrar</Link>
        </p>
      </form>
    </>
  );
};

export default Cadastro;
