import { Link } from "react-router";
import SeloPeca from "./SeloPeca";
import { formatarPreco } from "../utils/formatarPreco";
import { podeComprar } from "../utils/regrasCarrinho";

// Cartão de uma peça na vitrine.
// O botão Adicionar só aparece se a página passar o onAdicionar.
// Os botões Editar e Excluir só aparecem se a página passar o onExcluir:
// os dois são ações de administrador, então andam juntos.
const PecaCard = ({ peca, onAdicionar, onExcluir }) => {
  const disponivel = podeComprar(peca);

  return (
    <article className="card">
      <img className="card__foto" src={peca.foto} alt={peca.nome} loading="lazy" />

      <div className="card__corpo">
        <SeloPeca peca={peca} />
        <h2 className="card__nome">{peca.nome}</h2>
        <p className="card__marca">{peca.marca}</p>
        <p className="card__preco">{formatarPreco(peca.preco)}</p>

        <div className="card__acoes">
          <Link to={`/pecas/${peca.id}`} className="botao botao--primario">
            Detalhes
            {/* Sem isso, o leitor de tela ouviria vários "Detalhes" iguais */}
            <span className="sr-only"> de {peca.nome}</span>
          </Link>

          {onAdicionar && (
            <button
              type="button"
              className="botao botao--destaque"
              onClick={() => onAdicionar(peca)}
              disabled={!disponivel}
            >
              {disponivel ? "Adicionar" : "Indisponível"}
              <span className="sr-only"> {peca.nome}{disponivel && " ao carrinho"}</span>
            </button>
          )}
        </div>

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
