import { useCallback } from "react";
import { Link, useParams } from "react-router";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { desbloquearAdmin, verificarEmail } from "../database/usuarios";
import useCarregar from "../hooks/useCarregar";

// Páginas abertas pelos links dos e-mails que só fazem UMA ação:
// confirmar o e-mail (RF01) e desbloquear a conta do administrador (RNF03).
const ACOES = {
  verificar: {
    executar: verificarEmail,
    sucesso: "E-mail confirmado!",
    textoSucesso: "Sua conta está ativa. Agora é só entrar.",
    erro: "Este link de confirmação não vale mais. Se você pediu outro e-mail, use o link mais recente.",
    login: "/entrar",
  },
  desbloquear: {
    executar: desbloquearAdmin,
    sucesso: "Conta desbloqueada",
    textoSucesso: "Você já pode entrar de novo no painel do administrador.",
    erro: "Este link de desbloqueio não vale mais.",
    login: "/admin/entrar",
  },
};

// Cada link é executado UMA vez por visita, e a resposta fica guardada aqui.
// Por quê? No modo de desenvolvimento (StrictMode), o React roda o useEffect duas vezes.
// O desbloqueio apaga o token, então a segunda execução responderia "link inválido",
// mesmo com a conta desbloqueada. Com a resposta guardada, a segunda vez só reaproveita a primeira.
const respostas = new Map(); // "acao:token" -> Promise<true | false>

const executarUmaVez = (acao, token) => {
  const chave = `${acao}:${token}`;
  if (!respostas.has(chave)) {
    const resposta = ACOES[acao].executar(token).catch((falha) => {
      respostas.delete(chave); // deu erro (ex.: banco fora do ar): deixa tentar de novo
      throw falha;
    });
    respostas.set(chave, resposta);
  }
  return respostas.get(chave);
};

const LinkDoEmail = ({ acao }) => {
  const { token } = useParams();
  const config = ACOES[acao];

  // dados: true = deu certo; false = link inválido
  const buscar = useCallback(() => executarUmaVez(acao, token), [acao, token]);
  const {
    dados: resultado,
    carregando,
    erro,
  } = useCarregar(buscar, "Não foi possível abrir o link agora. Tente de novo em instantes.");

  if (erro) return <MensagemErro mensagem={erro} />;
  if (carregando) return <Carregando />;

  return (
    <section className="caixa-centro">
      <h1>{resultado ? config.sucesso : "Link inválido"}</h1>
      {resultado ? <p role="status">{config.textoSucesso}</p> : <MensagemErro mensagem={config.erro} />}
      <Link to={config.login} className="botao botao--primario">
        Entrar
      </Link>
    </section>
  );
};

export default LinkDoEmail;
