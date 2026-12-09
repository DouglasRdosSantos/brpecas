import { Link } from "react-router";
import FotoPeca from "./FotoPeca";
import SeloPeca from "./SeloPeca";
import EstoquePeca from "./EstoquePeca";
import Icone from "./Icone";
import { formatarPreco } from "../utils/formatarPreco";
import { podeComprar } from "../utils/regrasCarrinho";

// Cartão de uma peça na vitrine, igual ao protótipo (Tela 1):
// foto com selos, marca + código, nome, preço, estoque e o botão Adicionar.
// - onAdicionar: o botão Adicionar só aparece se a página passar essa função;
// - editavel: o botão Editar só aparece para o administrador (RF12);
// - compativel: true quando o cliente filtrou pelo veículo (mostra o selo "Compatível").
// O nome da peça é o link para a página dela; o CSS estica o link por cima
// do cartão todo, então clicar em qualquer parte (menos nos botões) abre a peça.
const PecaCard = ({ peca, onAdicionar, editavel = false, compativel = false }) => {
  const disponivel = podeComprar(peca);

  return (
    <article className="card">
      <div className="card__imagem">
        <FotoPeca className="card__foto" src={peca.foto} alt="" loading="lazy" />
        {compativel && (
          <span className="selo selo--compativel card__compativel">
            <Icone nome="check" tamanho={14} /> Compatível
          </span>
        )}
        <SeloPeca peca={peca} />
      </div>

      <div className="card__corpo">
        <p className="card__linha">
          <span className="card__marca">{peca.marca}</span>
          <span className="card__codigo">Cód. {peca.codigo}</span>
        </p>
        <h2 className="card__nome">
          <Link to={`/pecas/${peca.id}`} className="card__link">
            {peca.nome}
          </Link>
        </h2>
        {/* Preço e estoque na mesma linha, como no protótipo */}
        <div className="card__preco-linha">
          <p className="card__preco">{formatarPreco(peca.preco)}</p>
          <EstoquePeca peca={peca} />
        </div>

        {onAdicionar && (
          <button
            type="button"
            className="botao botao--primario botao--largo card__botao"
            onClick={() => onAdicionar(peca)}
            disabled={!disponivel}
          >
            {disponivel && <Icone nome="carrinho" tamanho={18} />}
            {disponivel ? "Adicionar" : "Indisponível"}
            <span className="sr-only"> {peca.nome}{disponivel && " ao carrinho"}</span>
          </button>
        )}

        {editavel && (
          <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario botao--largo card__botao">
            Editar<span className="sr-only"> {peca.nome}</span>
          </Link>
        )}
      </div>
    </article>
  );
};

export default PecaCard;
