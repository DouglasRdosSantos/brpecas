import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { listarEmails } from "../database/emails";
import useCarregar from "../hooks/useCarregar";
import { formatarDataCurta } from "../utils/formatarData";

// SIMULAÇÃO da caixa de e-mails. Mostra tudo que o sistema "enviou",
// para dar para testar a confirmação de cadastro, a troca de senha,
// o código do administrador e o desbloqueio de conta.
const Emails = () => {
  // listarEmails não tem parâmetros: é sempre a mesma função, então não precisa de useCallback
  const { dados: emails, carregando, erro } = useCarregar(
    listarEmails,
    "Não foi possível carregar os e-mails."
  );

  return (
    <>
      <CabecalhoPagina titulo="E-mails enviados" subtitulo="Simulação da caixa de e-mails do sistema." />

      <p className="aviso-simulacao">
        Este projeto não tem servidor de e-mail. Num sistema real, cada mensagem abaixo chegaria só
        na caixa de entrada da pessoa. Esta página existe para testar o sistema.
      </p>

      {carregando && <Carregando />}
      {erro && <MensagemErro mensagem={erro} />}
      {emails?.length === 0 && <p className="grade-vazia">Nenhum e-mail enviado ainda.</p>}

      <ul className="emails">
        {emails?.map((email) => (
          <li key={email.id} className="email">
            <h2 className="email__assunto">{email.assunto}</h2>
            <p className="email__meta">
              Para: {email.para} · {formatarDataCurta(email.enviado_em)}
            </p>
            <p>{email.texto}</p>
            {email.codigo && (
              <p className="email__codigo">
                Código: <strong>{email.codigo}</strong>
              </p>
            )}
            {email.link && (
              <Link to={email.link} className="botao botao--primario">
                {email.textoLink}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </>
  );
};

export default Emails;
