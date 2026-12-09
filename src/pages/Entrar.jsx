import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import LayoutConta from "../componentes/LayoutConta";
import Icone from "../componentes/Icone";
import CampoTexto from "../componentes/CampoTexto";
import CampoSenha from "../componentes/CampoSenha";
import MensagemErro from "../componentes/MensagemErro";
import { entrarCliente, reenviarVerificacao } from "../database/usuarios";
import { useSessao } from "../context/useSessao";
import { useCarrinho } from "../context/useCarrinho";

// RF02: login do cliente (Tela 3 do protótipo)
const Entrar = () => {
  const { entrar } = useSessao();
  // Para avisar que o carrinho de visitante não se perde ao entrar
  const { totalItens } = useCarrinho();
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
    try {
      await reenviarVerificacao(email);
      setMensagem("Enviamos um novo link de confirmação para o seu e-mail.");
    } catch (falha) {
      console.error(falha);
      setMensagem("Não foi possível reenviar agora. Tente de novo.");
    }
  };

  return (
    <LayoutConta titulo="Entrar na sua conta" subtitulo="Use o e-mail cadastrado na BRPeças.">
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
          icone="email"
          placeholder="seuemail@exemplo.com"
          autoComplete="email"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
        />

        <CampoSenha
          id="login-senha"
          rotulo="Senha"
          icone="cadeado"
          autoComplete="current-password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          aoLadoDoRotulo={<Link to="/esqueci-senha">Esqueci minha senha</Link>}
        />

        <button
          type="submit"
          className="botao botao--primario botao--grande botao--largo"
          disabled={enviando}
        >
          {enviando ? "Entrando..." : "Entrar"}
        </button>

        {/* RF06: o carrinho de visitante é juntado ao da conta depois do login */}
        {totalItens > 0 && (
          <p className="aviso aviso--info">
            <Icone nome="carrinho" tamanho={20} />
            <span>
              {totalItens === 1
                ? "O item do seu carrinho continua salvo depois do login."
                : `Os ${totalItens} itens do seu carrinho continuam salvos depois do login.`}
            </span>
          </p>
        )}

        <p className="divisor">
          <span>ou</span>
        </p>

        <Link to="/cadastro" className="botao botao--contorno botao--grande botao--largo">
          Criar conta grátis
        </Link>
        <p className="form-conta__nota">
          Cadastro com CPF ou CNPJ, para maiores de 18 anos. A conta é ativada após confirmar o
          e-mail.
        </p>
      </form>
    </LayoutConta>
  );
};

export default Entrar;
