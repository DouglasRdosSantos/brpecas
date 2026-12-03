import { Link } from "react-router";
import AvisoLadoOposto from "./AvisoLadoOposto";

// Caixa que aparece no canto da tela depois de clicar em "Adicionar".
// Fica fixa na tela (position: fixed) para ser vista mesmo com a página rolada.
// Não some sozinha: o cliente fecha quando terminar de ler.
const NotificacaoCarrinho = ({ notificacao, onAdicionarOposta, onRecusarOposta, onFechar }) => {
  if (!notificacao) return null;

  const { ok, mensagem, peca, pecaOposta } = notificacao;

  return (
    <div className={ok ? "notificacao" : "notificacao notificacao--erro"}>
      {/* role="status": o leitor de tela lê a mensagem assim que ela muda */}
      <p className="notificacao__texto" role="status">
        {mensagem}
      </p>

      {/* RN-05: só aparece quando a peça tem lado e falta a do outro lado */}
      {pecaOposta && (
        <AvisoLadoOposto
          nomePeca={peca.nome}
          ladoOposto={pecaOposta.lado}
          onAdicionar={onAdicionarOposta}
          onRecusar={onRecusarOposta}
        />
      )}

      <div className="notificacao__botoes">
        {ok && (
          <Link to="/carrinho" className="botao botao--primario">
            Ver carrinho
          </Link>
        )}
        <button type="button" className="botao botao--secundario" onClick={onFechar}>
          Fechar<span className="sr-only"> aviso</span>
        </button>
      </div>
    </div>
  );
};

export default NotificacaoCarrinho;
