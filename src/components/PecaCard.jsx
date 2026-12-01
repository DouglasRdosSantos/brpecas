import { Link } from "react-router";
import SeloPeca from "./SeloPeca";
import { formatarPreco } from "../utils/formatarPreco";

// Cartão de uma peça na vitrine.
// Os botões Editar e Excluir só aparecem se a página passar o onExcluir:
// os dois são ações de administrador, então andam juntos.
const PecaCard = ({ peca, onExcluir }) => {
  return (
    <article className="card">
      <img className="card__foto" src={peca.foto} alt={peca.nome} loading="lazy" />

      <div className="card__corpo">
        <SeloPeca peca={peca} />
        <h2 className="card__nome">{peca.nome}</h2>
        <p className="card__marca">{peca.marca}</p>
        <p className="card__preco">{formatarPreco(peca.preco)}</p>

        <Link to={`/pecas/${peca.id}`} className="botao botao--primario">
          Ver detalhes
          {/* Sem isso, o leitor de tela ouviria vários "Ver detalhes" iguais */}
          <span className="sr-only"> de {peca.nome}</span>
        </Link>

        {onExcluir && (
          <div className="card__acoes">
            <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario">
              Editar<span className="sr-only"> {peca.nome}</span>
            </Link>
            <button
              type="button"
              className="botao botao--perigo"
              onClick={() => onExcluir(peca.id)}
            >
              Excluir<span className="sr-only"> {peca.nome}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};

export default PecaCard;
