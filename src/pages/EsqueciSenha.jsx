import { useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoTexto from "../components/CampoTexto";
import { pedirRedefinicao } from "../database/usuarios";
import { validarEmail } from "../utils/validacoes";

// "Esqueci minha senha" (cliente e administrador)
const EsqueciSenha = () => {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    if (!validarEmail(email)) {
      setErro("Informe um e-mail válido, como nome@exemplo.com.");
      return;
    }

    setErro("");
    setEnviando(true);
    await pedirRedefinicao(email);
    setEnviando(false);
    setEnviado(true);
  };

  if (enviado) {
    return (
      <section className="caixa-centro" role="status">
        <h1>Verifique seu e-mail</h1>
        {/* A mesma resposta para qualquer e-mail: não contamos quem tem conta na loja */}
        <p>
          Se <strong>{email}</strong> estiver cadastrado, você vai receber um link para criar uma
          nova senha. O link vale por 1 hora.
        </p>
        <p className="aviso-simulacao">
          Simulação: abra a página <Link to="/emails">E-mails enviados</Link> para ver o link.
        </p>
      </section>
    );
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Esqueci minha senha"
        subtitulo="Informe o e-mail da sua conta para receber um link de redefinição."
      />

      <form className="form-conta" onSubmit={enviar} noValidate>
        <CampoTexto
          id="esqueci-email"
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
          erro={erro}
        />
        <button type="submit" className="botao botao--destaque" disabled={enviando}>
          {enviando ? "Enviando..." : "Enviar link"}
        </button>
        <p>
          Lembrou a senha? <Link to="/entrar">Entrar</Link>
        </p>
      </form>
    </>
  );
};

export default EsqueciSenha;
