import { Link } from "react-router";
import Icone from "../componentes/Icone";
import Carrossel from "../componentes/Carrossel";
import GradePecas from "../componentes/GradePecas";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NotificacaoCarrinho from "../componentes/NotificacaoCarrinho";
import banners from "../dados/banners";
import { categorias } from "../dados/categorias";
import usePecasAtivas from "../hooks/usePecasAtivas";
import { useAdicionarAoCarrinho } from "../context/useAdicionarAoCarrinho";
import { useSessao } from "../context/useSessao";
import { podeComprar } from "../utils/regrasCarrinho";

// Quantas peças aparecem em "Peças em destaque"
const TOTAL_DESTAQUES = 4;

// RF04: página inicial. Tem o slogan, o carrossel de banners, os atalhos das categorias
// e algumas peças em destaque. A busca com autocompletar fica no cabeçalho (Menu),
// e a busca completa, com filtros e paginação, na página Catalogo (/catalogo).
const Inicio = () => {
  const { ehAdmin } = useSessao();
  const { adicionarPeca, notificacao, adicionarOposta, recusarOposta, fecharNotificacao } =
    useAdicionarAoCarrinho();
  const { pecas, carregando, erro } = usePecasAtivas();

  // Destaques: as primeiras peças que dá para comprar agora (ativas e com estoque)
  const destaques = pecas.filter(podeComprar).slice(0, TOTAL_DESTAQUES);

  // RN-05: procura a peça do lado oposto na lista que já veio do banco
  const adicionarDestaque = (peca) => {
    const pecaOposta = pecas.find((item) => item.id === peca.par_lado_id) ?? null;
    adicionarPeca(peca, pecaOposta);
  };

  return (
    <>
      <section className="inicio__destaque" aria-labelledby="titulo-inicio">
        <p className="conta-layout__pilula">Peças para o seu carro, sem erro</p>
        <h1 id="titulo-inicio">
          A peça certa, <span>já na primeira compra.</span>
        </h1>
        <p className="inicio__texto">
          Compatibilidade confirmada pelo chassi, itens de segurança vendidos em pares e entrega para
          todo o Brasil.
        </p>
        <div className="inicio__botoes">
          <Link to="/catalogo" className="botao botao--primario botao--grande">
            <Icone nome="busca" tamanho={20} /> Ver o catálogo
          </Link>
          <Link to="/pedidos" className="botao botao--claro botao--grande">
            <Icone nome="caminhao" tamanho={20} /> Rastrear pedido
          </Link>
        </div>
      </section>

      <Carrossel banners={banners} />

      <section className="inicio__secao" aria-labelledby="titulo-categorias">
        <h2 id="titulo-categorias">Categorias</h2>
        <ul className="inicio__categorias">
          {categorias.map((categoria) => (
            <li key={categoria}>
              {/* encodeURIComponent: "Suspensão" tem acento e precisa ir codificado no endereço */}
              <Link
                to={`/catalogo?categoria=${encodeURIComponent(categoria)}`}
                className="inicio__categoria"
              >
                {categoria}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="inicio__secao" aria-labelledby="titulo-destaques">
        <h2 id="titulo-destaques">Peças em destaque</h2>

        {erro && <MensagemErro mensagem={erro} />}
        {carregando ? (
          <Carregando />
        ) : (
          <GradePecas pecas={destaques} onAdicionar={adicionarDestaque} editavel={ehAdmin} />
        )}

        <p className="inicio__ver-todas">
          <Link to="/catalogo" className="botao botao--primario">
            Ver o catálogo completo
          </Link>
        </p>
      </section>

      <NotificacaoCarrinho
        notificacao={notificacao}
        onAdicionarOposta={adicionarOposta}
        onRecusarOposta={recusarOposta}
        onFechar={fecharNotificacao}
      />
    </>
  );
};

export default Inicio;
