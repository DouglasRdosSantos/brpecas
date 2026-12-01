import { Link, useParams } from "react-router";
import SeloPeca from "../components/SeloPeca";
import TabelaCompatibilidade from "../components/TabelaCompatibilidade";
import NaoEncontrada from "../components/NaoEncontrada";
import pecasExemplo from "../data/pecasExemplo";
import { formatarPreco } from "../utils/formatarPreco";

// PÁGINA TEMPORÁRIA: procura a peça nos dados de exemplo.
const PecaPage = () => {
  // O id vem da URL como TEXTO ("5"), por isso convertemos com Number()
  const { id } = useParams();
  const peca = pecasExemplo.find((item) => item.id === Number(id));

  if (!peca) {
    return <NaoEncontrada />;
  }

  // RN-05: se a peça tem lado, procuramos a peça do lado oposto para oferecer o link
  const pecaOposta = peca.par_lado_id
    ? pecasExemplo.find((item) => item.id === peca.par_lado_id)
    : null;

  return (
    <article className="detalhe">
      <img className="detalhe__foto" src={peca.foto} alt={peca.nome} />

      <div className="detalhe__info">
        <SeloPeca peca={peca} />
        <h1>{peca.nome}</h1>
        <p className="detalhe__preco">{formatarPreco(peca.preco)}</p>

        <dl className="detalhe__dados">
          <dt>Código</dt>
          <dd>{peca.codigo}</dd>
          <dt>Marca</dt>
          <dd>{peca.marca}</dd>
          <dt>Categoria</dt>
          <dd>{peca.categoria}</dd>
          <dt>Estoque</dt>
          <dd>{peca.estoque} unidade(s)</dd>
          <dt>Garantia</dt>
          <dd>{peca.garantia_meses} meses</dd>
        </dl>

        <p>{peca.descricao}</p>

        {pecaOposta && (
          <p>
            <Link to={`/pecas/${pecaOposta.id}`}>Ver também: {pecaOposta.nome}</Link>
          </p>
        )}

        <div className="detalhe__botoes">
          {/* Por enquanto o botão não faz nada: o carrinho é a próxima etapa */}
          <button type="button" className="botao botao--destaque" disabled={peca.estoque === 0}>
            {peca.estoque === 0 ? "Indisponível" : "Adicionar ao carrinho"}
          </button>
          <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario">
            Editar peça
          </Link>
          <Link to="/" className="botao botao--secundario">
            Voltar
          </Link>
        </div>
      </div>

      <section className="detalhe__compat" aria-labelledby="titulo-compat">
        <h2 id="titulo-compat">Compatibilidade</h2>
        <TabelaCompatibilidade compatibilidades={peca.compatibilidades} />
      </section>
    </article>
  );
};

export default PecaPage;
