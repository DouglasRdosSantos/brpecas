import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import FotoPeca from "../componentes/FotoPeca";
import SeloPeca from "../componentes/SeloPeca";
import EstoquePeca from "../componentes/EstoquePeca";
import Icone from "../componentes/Icone";
import TabelaCompatibilidade from "../componentes/TabelaCompatibilidade";
import NaoEncontrada from "../componentes/NaoEncontrada";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NotificacaoCarrinho from "../componentes/NotificacaoCarrinho";
import { buscarPeca } from "../database/db";
import { formatarPreco } from "../utils/formatarPreco";
import { estaAtiva, passoQuantidade, podeComprar, quantidadeMaxima } from "../utils/regrasCarrinho";
import { useCarrinho } from "../context/useCarrinho";
import { useAdicionarAoCarrinho } from "../context/useAdicionarAoCarrinho";
import { useSessao } from "../context/useSessao";

// Seletor de quantidade (− 2 +) e botão de adicionar, como no protótipo (Tela 2).
// Fica num componente separado e recebe key={peca.id} na página:
// ao trocar de peça, o React cria um novo e a quantidade volta ao começo.
const CompraPeca = ({ peca, noCarrinho, onAdicionar }) => {
  const passo = passoQuantidade(peca); // RN-03: 2 no item de segurança, 1 nos outros
  // Quanto ainda cabe, descontando o que já está no carrinho
  const cabe = Math.max(0, quantidadeMaxima(peca) - noCarrinho);
  const [quantidade, setQuantidade] = useState(passo);
  const disponivel = podeComprar(peca) && cabe >= passo;

  const textoBotao = peca.item_seguranca
    ? quantidade === 2
      ? "Adicionar o par ao carrinho"
      : `Adicionar ${quantidade / 2} pares ao carrinho`
    : "Adicionar ao carrinho";

  return (
    <div className="compra">
      <div className="quantidade" role="group" aria-label="Quantidade">
        <button
          type="button"
          className="quantidade__botao"
          onClick={() => setQuantidade(quantidade - passo)}
          disabled={!disponivel || quantidade <= passo}
        >
          <Icone nome="menos" tamanho={18} />
          <span className="sr-only">Diminuir {passo === 2 ? "um par" : "uma unidade"}</span>
        </button>
        {/* aria-live: o leitor de tela fala o número novo depois de cada clique */}
        <span className="quantidade__valor" aria-live="polite">
          {disponivel ? quantidade : 0}
        </span>
        <button
          type="button"
          className="quantidade__botao"
          onClick={() => setQuantidade(quantidade + passo)}
          disabled={!disponivel || quantidade + passo > cabe}
        >
          <Icone nome="mais" tamanho={18} />
          <span className="sr-only">Aumentar {passo === 2 ? "um par" : "uma unidade"}</span>
        </button>
      </div>

      <button
        type="button"
        className="botao botao--primario botao--grande compra__botao"
        disabled={!disponivel}
        onClick={() => {
          onAdicionar(quantidade);
          setQuantidade(passo);
        }}
      >
        <Icone nome="carrinho" tamanho={20} />
        {disponivel ? textoBotao : "Indisponível"}
      </button>
    </div>
  );
};

// RF06: página de detalhes da peça (Tela 2 do protótipo).
const PecaDetalhe = () => {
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

  const noCarrinho = quantidadeDe(peca.id);
  // Só indicamos o outro lado se ele ainda está à venda (o admin vê sempre)
  const mostrarOposta = pecaOposta && (estaAtiva(pecaOposta) || ehAdmin);

  return (
    <article className="detalhe">
      {/* Trilha de navegação: Início › Catálogo › Freios › Pastilha... */}
      <nav aria-label="Você está em" className="trilha detalhe__trilha">
        <ol>
          <li>
            <Link to="/">Início</Link>
          </li>
          <li>
            <Link to="/catalogo">Catálogo</Link>
          </li>
          <li>
            <Link to={`/catalogo?categoria=${encodeURIComponent(peca.categoria)}`}>
              {peca.categoria}
            </Link>
          </li>
          <li aria-current="page">{peca.nome}</li>
        </ol>
      </nav>

      <div className="detalhe__coluna">
        <div className="bloco detalhe__galeria">
          <div className="detalhe__imagem">
            <FotoPeca className="detalhe__foto" src={peca.foto} alt={peca.nome} />
            <SeloPeca peca={peca} />
          </div>
        </div>

        <div className="bloco detalhe__garantia">
          <span className="icone-redondo icone-redondo--verde">
            <Icone nome="escudo" tamanho={22} />
          </span>
          <div>
            <p className="detalhe__garantia-titulo">
              Garantia do fabricante: {peca.garantia_meses} meses
            </p>
            <p>
              Com nota fiscal e comprovante de instalação por profissional. Arrependimento em até 7
              dias.
            </p>
          </div>
        </div>
      </div>

      <div className="detalhe__info">
        <p className="card__linha">
          <span className="card__marca">{peca.marca}</span>
          <span className="card__codigo">Cód. {peca.codigo}</span>
        </p>
        <h1>{peca.nome}</h1>
        <p className="detalhe__descricao">{peca.descricao}</p>

        <p className="detalhe__preco">
          {formatarPreco(peca.preco)}
          <span className="detalhe__preco-info">
            {peca.item_seguranca
              ? ` por unidade · ${formatarPreco(peca.preco * 2)} o par`
              : " por unidade"}
          </span>
        </p>
        <EstoquePeca peca={peca} completo />

        {/* RF12: quem chega por um link antigo vê a peça, mas sabe que não dá para comprar */}
        {!estaAtiva(peca) && (
          <p className="aviso aviso--erro">Esta peça saiu de linha e não está mais à venda.</p>
        )}

        {/* RN-03: item de segurança só em pares */}
        {peca.item_seguranca && (
          <div className="aviso aviso--alerta">
            <Icone nome="alerta" tamanho={22} />
            <p>
              <strong>Item de segurança: vendido somente em pares.</strong> A quantidade sobe de 2
              em 2 para os dois lados do eixo frearem (ou rodarem) por igual.
            </p>
          </div>
        )}

        {/* RN-05: peça com lado avisa sobre o outro lado */}
        {peca.lado && (
          <div className="aviso aviso--info">
            <Icone nome="setas" tamanho={22} />
            <p>
              <strong>Esta é a peça do lado {peca.lado}.</strong>{" "}
              {mostrarOposta ? (
                <Link to={`/pecas/${pecaOposta.id}`}>Ver também: {pecaOposta.nome}</Link>
              ) : (
                "Confira se você precisa também da peça do outro lado."
              )}
            </p>
          </div>
        )}

        {noCarrinho > 0 && (
          <p className="detalhe__no-carrinho">
            <Icone nome="carrinho" tamanho={18} /> Você tem {noCarrinho} desta peça no{" "}
            <Link to="/carrinho">carrinho</Link>.
          </p>
        )}

        <CompraPeca
          key={peca.id}
          peca={peca}
          noCarrinho={noCarrinho}
          onAdicionar={(quantidade) => adicionarPeca(peca, pecaOposta, quantidade)}
        />

        {/* RN-04: o chassi é conferido antes do envio */}
        <div className="aviso aviso--sucesso">
          <Icone nome="escudo" tamanho={22} />
          <p>
            <strong>Confirme pelo chassi no checkout.</strong> Nossa equipe técnica confere antes do
            envio e, se a peça confirmada não servir, pagamos o frete da devolução.
          </p>
        </div>

        {ehAdmin && (
          <p>
            <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario">
              Editar peça
            </Link>
          </p>
        )}

        <section className="bloco detalhe__compat" aria-labelledby="titulo-compat">
          <h2 id="titulo-compat">Veículos compatíveis</h2>
          <TabelaCompatibilidade compatibilidades={peca.compatibilidades} />
        </section>
      </div>

      <NotificacaoCarrinho
        notificacao={notificacao}
        onAdicionarOposta={adicionarOposta}
        onRecusarOposta={recusarOposta}
        onFechar={fecharNotificacao}
      />
    </article>
  );
};

export default PecaDetalhe;
