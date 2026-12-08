import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import ItemCarrinho from "../components/ItemCarrinho";
import ResumoCarrinho from "../components/ResumoCarrinho";
import AvisoLadoOposto from "../components/AvisoLadoOposto";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import { listarPecas } from "../database/db";
import { useCarrinho } from "../context/useCarrinho";
import { podeComprar } from "../utils/regrasCarrinho";

const Carrinho = () => {
  const {
    itens,
    carregado,
    quantidadeDe,
    adicionar,
    alterarQuantidade,
    remover,
    limpar,
    sincronizar,
    ladoRecusado,
    recusarLadoOposto,
  } = useCarrinho();

  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  // O carrinho só guarda { id, quantidade }. Buscamos as peças no banco
  // para ter nome, preço, foto e estoque atualizados.
  useEffect(() => {
    let ignorar = false;

    const carregar = async () => {
      try {
        const dados = await listarPecas();
        if (ignorar) return;
        setPecas(dados);
        // Tira do carrinho peças inativadas ou sem estoque e corrige quantidades
        sincronizar(dados);
      } catch (erro) {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar o carrinho.");
      } finally {
        if (!ignorar) setCarregando(false);
      }
    };
    carregar();

    return () => {
      ignorar = true;
    };
  }, [sincronizar]);

  // Junta cada item do carrinho com os dados da peça: { ...peca, quantidade }
  const linhas = itens
    .map((item) => {
      const peca = pecas.find((p) => p.id === item.id);
      return peca ? { ...peca, quantidade: item.quantidade } : null;
    })
    .filter((linha) => linha !== null);

  // RN-05: peças com lado cuja peça do outro lado não está no carrinho
  const avisosLado = linhas
    .filter((linha) => linha.par_lado_id && !ladoRecusado(linha.id))
    .filter((linha) => quantidadeDe(linha.par_lado_id) === 0)
    .map((linha) => ({
      peca: linha,
      oposta: pecas.find((p) => p.id === linha.par_lado_id),
    }))
    .filter(({ oposta }) => oposta && podeComprar(oposta));

  const adicionarOposta = (oposta) => {
    const resultado = adicionar(oposta);
    setMensagem(resultado.mensagem);
  };

  const limparCarrinho = () => {
    if (!confirm("Deseja tirar todas as peças do carrinho?")) return;
    limpar();
    setMensagem("");
  };

  // "carregado" é false enquanto o carrinho da conta ainda está vindo do banco
  if (carregando || !carregado) {
    return <Carregando />;
  }

  if (erro) {
    return <MensagemErro mensagem={erro} />;
  }

  if (linhas.length === 0) {
    return (
      <>
        <CabecalhoPagina titulo="Carrinho" />
        <section className="carrinho-vazio">
          <p>Seu carrinho está vazio.</p>
          <Link to="/" className="botao botao--primario">
            Ver o catálogo
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <CabecalhoPagina titulo="Carrinho" subtitulo="Confira as peças antes de finalizar." />

      {/* Mensagem depois de adicionar a peça do lado oposto */}
      <p className="carrinho__mensagem" role="status">
        {mensagem}
      </p>

      {avisosLado.map(({ peca, oposta }) => (
        <AvisoLadoOposto
          key={peca.id}
          nomePeca={peca.nome}
          ladoOposto={oposta.lado}
          onAdicionar={() => adicionarOposta(oposta)}
          onRecusar={() => recusarLadoOposto(peca.id)}
        />
      ))}

      <div className="carrinho">
        <div>
          <ul className="carrinho__lista">
            {linhas.map((linha) => (
              <ItemCarrinho
                key={linha.id}
                item={linha}
                onAlterar={(quantidade) => alterarQuantidade(linha, quantidade)}
                onRemover={() => remover(linha.id)}
              />
            ))}
          </ul>

          <button
            type="button"
            className="botao botao--secundario carrinho__limpar"
            onClick={limparCarrinho}
          >
            Limpar carrinho
          </button>
        </div>

        <ResumoCarrinho itens={linhas}>
          <p className="campo__dica">O frete é calculado na próxima etapa.</p>
          {/* Quem não entrou vai para o login e volta para cá depois (RF07) */}
          <Link to="/checkout" className="botao botao--destaque resumo__botao">
            Finalizar compra
          </Link>
        </ResumoCarrinho>
      </div>
    </>
  );
};

export default Carrinho;
