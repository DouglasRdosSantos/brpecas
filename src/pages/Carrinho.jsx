import { useEffect, useState } from "react";
import { Link } from "react-router";
import EtapasCompra from "../componentes/EtapasCompra";
import Icone from "../componentes/Icone";
import ItemCarrinho from "../componentes/ItemCarrinho";
import ResumoCarrinho from "../componentes/ResumoCarrinho";
import AvisoLadoOposto from "../componentes/AvisoLadoOposto";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { listarPecas } from "../database/db";
import { useCarrinho } from "../context/useCarrinho";
import { podeComprar } from "../utils/regrasCarrinho";

// RF07: carrinho (Tela 4 do protótipo), a 1ª das 5 etapas da compra.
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
        <EtapasCompra atual={1} />
        <section className="bloco carrinho-vazio">
          <span className="icone-redondo icone-redondo--azul">
            <Icone nome="carrinho" tamanho={28} />
          </span>
          <h1>Seu carrinho está vazio</h1>
          <p>Encontre a peça certa para o seu carro no catálogo.</p>
          <Link to="/catalogo" className="botao botao--primario">
            Ver o catálogo
          </Link>
        </section>
      </>
    );
  }

  const unidades = linhas.reduce((soma, linha) => soma + linha.quantidade, 0);

  return (
    <>
      <EtapasCompra atual={1} />

      <div className="carrinho">
        <section className="bloco carrinho__itens" aria-labelledby="titulo-carrinho">
          <div className="carrinho__topo">
            <div>
              <h1 id="titulo-carrinho">Meu carrinho</h1>
              <p className="carrinho__conta">
                {linhas.length} {linhas.length === 1 ? "produto" : "produtos"} · {unidades}{" "}
                {unidades === 1 ? "unidade" : "unidades"}
              </p>
            </div>
            <button type="button" className="botao-link botao-link--perigo" onClick={limparCarrinho}>
              <Icone nome="lixeira" tamanho={18} /> Limpar carrinho
            </button>
          </div>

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

          {/* Mensagem depois de adicionar a peça do lado oposto */}
          <p className="carrinho__mensagem" role="status">
            {mensagem}
          </p>

          {/* RN-05: oferece a peça do outro lado */}
          {avisosLado.map(({ peca, oposta }) => (
            <AvisoLadoOposto
              key={peca.id}
              peca={peca}
              pecaOposta={oposta}
              onAdicionar={() => adicionarOposta(oposta)}
              onRecusar={() => recusarLadoOposto(peca.id)}
            />
          ))}

          {/* RNF11: o carrinho é o mesmo em todas as abas e, logado, em qualquer aparelho */}
          <p className="carrinho__salvo">
            <Icone nome="atualizar" tamanho={16} /> Carrinho salvo: igual em todas as abas e, com a
            conta, em qualquer dispositivo ou navegador.
          </p>
        </section>

        <ResumoCarrinho itens={linhas}>
          {/* Quem não entrou vai para o login e volta para cá depois (RF07) */}
          <Link to="/checkout" className="botao botao--primario botao--grande botao--largo">
            Continuar para identificação
          </Link>
          <p className="resumo__seguro">
            <Icone nome="cadeado" tamanho={16} /> Ambiente seguro · dados protegidos pela LGPD
          </p>
        </ResumoCarrinho>
      </div>
    </>
  );
};

export default Carrinho;
