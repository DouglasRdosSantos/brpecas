import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoTexto from "../components/CampoTexto";
import CampoSenha from "../components/CampoSenha";
import MensagemErro from "../components/MensagemErro";
import { entrarCliente, reenviarVerificacao } from "../database/usuarios";
import { useSessao } from "../context/useSessao";

// RF02: login do cliente
const Entrar = () => {
  const { entrar } = useSessao();
  const navigate = useNavigate();
  const location = useLocation();
  // Se veio de uma página que pede login, volta para ela depois de entrar
  const destino = location.state?.de ?? "/";

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [naoVerificado, setNaoVerificado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    setErro("");
    setMensagem("");
    setNaoVerificado(false);

    if (email.trim() === "" || senha === "") {
      setErro("Preencha o e-mail e a senha.");
      return;
    }

    setEnviando(true);
    try {
      const resultado = await entrarCliente(email, senha);
      if (resultado.ok) {
        entrar(resultado.usuario);
        navigate(destino, { replace: true });
        return;
      }
      setErro(resultado.erro);
      setNaoVerificado(Boolean(resultado.naoVerificado));
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível entrar. Tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  const reenviar = async () => {
    await reenviarVerificacao(email);
    setMensagem("Enviamos um novo link de confirmação para o seu e-mail.");
  };

  return (
    <>
      <CabecalhoPagina titulo="Entrar" subtitulo="Acesse sua conta da BR Peças." />

      <form className="form-conta" onSubmit={enviar} noValidate>
        {erro && <MensagemErro mensagem={erro} />}

        {naoVerificado && (
          <button type="button" className="botao botao--secundario" onClick={reenviar}>
            Reenviar e-mail de confirmação
          </button>
        )}
        <p role="status" className="caixa-centro__status">
          {mensagem}
        </p>

        <CampoTexto
          id="login-email"
          rotulo="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
        />

        <CampoSenha
          id="login-senha"
          rotulo="Senha"
          autoComplete="current-password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
        />

        <p className="form-conta__link-direita">
          <Link to="/esqueci-senha">Esqueci minha senha</Link>
        </p>

        <button type="submit" className="botao botao--destaque" disabled={enviando}>
          {enviando ? "Entrando..." : "Entrar"}
        </button>

        <p>
          Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
        </p>
      </form>
    </>
  );
};

export default Entrar;
