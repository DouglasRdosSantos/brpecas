import { useCallback, useState } from "react";
import { Link, useParams } from "react-router";
import LayoutConta from "../componentes/LayoutConta";
import CampoSenha from "../componentes/CampoSenha";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { consultarRedefinicao, redefinirSenha } from "../database/usuarios";
import { TAMANHO_MINIMO_SENHA, regrasSenha, senhaForte } from "../utils/validacoes";
import useCarregar from "../hooks/useCarregar";

// Página aberta pelo link do e-mail "Redefinição de senha"
const RedefinirSenha = () => {
  const { token } = useParams();
  // dados: null = link inválido; { perfil } = link válido
  const buscar = useCallback(() => consultarRedefinicao(token), [token]);
  const {
    dados: link,
    carregando,
    erro: erroCarregar,
  } = useCarregar(buscar, "Não foi possível abrir o link agora. Tente de novo em instantes.");

  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState("");
  const [concluido, setConcluido] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (erroCarregar) return <MensagemErro mensagem={erroCarregar} />;
  if (carregando) return <Carregando />;

  if (link === null) {
    return (
      <section className="caixa-centro">
        <h1>Link inválido</h1>
        <MensagemErro mensagem="Este link é inválido, já foi usado ou passou de 1 hora." />
        <Link to="/esqueci-senha" className="botao botao--primario">
          Pedir um novo link
        </Link>
      </section>
    );
  }

  // Cliente: mínimo de 8 caracteres. Administrador: 12 (RNF01).
  const minimo = TAMANHO_MINIMO_SENHA[link.perfil];
  const paginaLogin = link.perfil === "admin" ? "/admin/entrar" : "/entrar";

  if (concluido) {
    return (
      <section className="caixa-centro" role="status">
        <h1>Senha alterada</h1>
        <p>Pronto! Agora você já pode entrar com a nova senha.</p>
        <Link to={paginaLogin} className="botao botao--primario">
          Entrar
        </Link>
      </section>
    );
  }

  const enviar = async (evento) => {
    evento.preventDefault();
    const novosErros = {};
    if (!senhaForte(senha, minimo)) novosErros.senha = "A senha ainda não cumpre todas as regras da lista.";
    if (confirmacao !== senha || confirmacao === "") novosErros.confirmacao = "As duas senhas precisam ser iguais.";
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setEnviando(true);
    setErroGeral("");
    try {
      const resultado = await redefinirSenha(token, senha);
      if (resultado.ok) setConcluido(true);
      else setErroGeral(resultado.erro);
    } catch (falha) {
      console.error(falha);
      setErroGeral("Não foi possível salvar a nova senha. Tente de novo.");
    } finally {
      // finally: roda com ou sem erro, então o botão nunca fica travado em "Salvando..."
      setEnviando(false);
    }
  };

  return (
    <LayoutConta titulo="Criar nova senha">
      <form className="form-conta" onSubmit={enviar} noValidate>
        {erroGeral && <MensagemErro mensagem={erroGeral} />}

        <CampoSenha
          id="nova-senha"
          rotulo="Nova senha"
          autoComplete="new-password"
          value={senha}
          onChange={(evento) => setSenha(evento.target.value)}
          regras={regrasSenha(senha, minimo)}
          erro={erros.senha}
        />
        <CampoSenha
          id="nova-senha-confirmacao"
          rotulo="Confirme a nova senha"
          autoComplete="new-password"
          value={confirmacao}
          onChange={(evento) => setConfirmacao(evento.target.value)}
          erro={erros.confirmacao}
        />
        <button type="submit" className="botao botao--destaque" disabled={enviando}>
          {enviando ? "Salvando..." : "Salvar nova senha"}
        </button>
      </form>
    </LayoutConta>
  );
};

export default RedefinirSenha;
