import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import FotoPeca from "../components/FotoPeca";
import SeloPeca from "../components/SeloPeca";
import TabelaCompatibilidade from "../components/TabelaCompatibilidade";
import NaoEncontrada from "../components/NaoEncontrada";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import NotificacaoCarrinho from "../components/NotificacaoCarrinho";
import { buscarPeca } from "../database/db";
import { formatarPreco } from "../utils/formatarPreco";
import { estaAtiva, podeComprar } from "../utils/regrasCarrinho";
import { useCarrinho } from "../context/useCarrinho";
import { useAdicionarAoCarrinho } from "../context/useAdicionarAoCarrinho";
import { useSessao } from "../context/useSessao";

const PecaPage = () => {
  const { id } = useParams();
  const { ehAdmin } = useSessao();
  const { quantidadeDe } = useCarrinho();
  const { adicionarPeca, notificacao, adicionarOposta, recusarOposta, fecharNotificacao } =
    useAdicionarAoCarrinho();
  const [peca, setPeca] = useState(null);
  const [pecaOposta, setPecaOposta] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Roda de novo quando o id da URL muda (ex.: clicar em "Ver também: Farol direito")
  useEffect(() => {
    // Se o usuário trocar de peça antes da busca anterior terminar,
    // "ignorar" impede que a resposta antiga apareça por cima da nova.
    let ignorar = false;

    const carregar = async () => {
      try {
        const encontrada = await buscarPeca(id);

        // RN-05: se a peça tem lado, buscamos também a peça do lado oposto
        const oposta = encontrada?.par_lado_id ? await buscarPeca(encontrada.par_lado_id) : null;

        if (ignorar) return;
        setPeca(encontrada ?? null); // ?? null: undefined (não achou) vira null
        setPecaOposta(oposta ?? null);
        setErro("");
      } catch (erro) {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar a peça.");
      } finally {
        if (!ignorar) setCarregando(false);
      }
    };
    carregar();

    return () => {
      ignorar = true;
    };
  }, [id]);

  if (carregando) {
    return <Carregando />;
  }

  if (erro) {
    return <MensagemErro mensagem={erro} />;
  }

  if (!peca) {
    return <NaoEncontrada />;
  }

  const disponivel = podeComprar(peca);
  const noCarrinho = quantidadeDe(peca.id);

  return (
    <article className="detalhe">
      <FotoPeca className="detalhe__foto" src={peca.foto} alt={peca.nome} />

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

        {/* RF12: quem chega por um link antigo vê a peça, mas sabe que não dá para comprar */}
        {!estaAtiva(peca) && (
          <p className="detalhe__inativa">Esta peça saiu de linha e não está mais à venda.</p>
        )}

        {/* Só indicamos o outro lado se ele ainda está à venda (o admin vê sempre) */}
        {pecaOposta && (estaAtiva(pecaOposta) || ehAdmin) && (
          <p>
            <Link to={`/pecas/${pecaOposta.id}`}>Ver também: {pecaOposta.nome}</Link>
          </p>
        )}

        {noCarrinho > 0 && (
          <p className="detalhe__no-carrinho">Você tem {noCarrinho} desta peça no carrinho.</p>
        )}

        <div className="detalhe__botoes">
          <button
            type="button"
            className="botao botao--destaque"
            disabled={!disponivel}
            onClick={() => adicionarPeca(peca, pecaOposta)}
          >
            {disponivel ? "Adicionar ao carrinho" : "Indisponível"}
          </button>
          {ehAdmin && (
            <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario">
              Editar peça
            </Link>
          )}
          <Link to="/" className="botao botao--secundario">
            Voltar
          </Link>
        </div>
      </div>

      <section className="detalhe__compat" aria-labelledby="titulo-compat">
        <h2 id="titulo-compat">Compatibilidade</h2>
        <TabelaCompatibilidade compatibilidades={peca.compatibilidades} />
      </section>

      <NotificacaoCarrinho
        notificacao={notificacao}
        onAdicionarOposta={adicionarOposta}
        onRecusarOposta={recusarOposta}
        onFechar={fecharNotificacao}
      />
    </article>
  );
};

export default PecaPage;
