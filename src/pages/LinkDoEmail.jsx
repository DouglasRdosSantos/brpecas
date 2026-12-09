import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { desbloquearAdmin, verificarEmail } from "../database/usuarios";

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

const LinkDoEmail = ({ acao }) => {
  const { token } = useParams();
  const config = ACOES[acao];
  // null = carregando; true = deu certo; false = link inválido
  const [resultado, setResultado] = useState(null);

  useEffect(() => {
    let ignorar = false;
    config.executar(token).then((deuCerto) => {
      if (!ignorar) setResultado(deuCerto);
    });
    return () => {
      ignorar = true;
    };
  }, [token, config]);

  if (resultado === null) return <Carregando />;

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
