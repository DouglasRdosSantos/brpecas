import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import NaoEncontrada from "../components/NaoEncontrada";
import PagamentoPedido from "../components/PagamentoPedido";
import DevolucaoPedido from "../components/DevolucaoPedido";
import { buscarPedido } from "../database/pedidos";
import { STATUS, cancelarPedido } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarEndereco } from "../utils/formatarEndereco";
import { textoPrazo } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { descreverPagamento, tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataHora } from "../utils/formatarData";

// Mensagem do topo, conforme a situação do pedido
const mensagemTopo = (pedido) => {
  if (pedido.status === STATUS.pago) return { texto: "Pagamento aprovado!", tipo: "sucesso" };
  // Situações que o administrador muda (RF13)
  if (pedido.status === STATUS.separacao) {
    return { texto: "Estamos separando as suas peças.", tipo: "sucesso" };
  }
  if (pedido.status === STATUS.enviado) return { texto: "Seu pedido está a caminho!", tipo: "sucesso" };
  if (pedido.status === STATUS.entregue) return { texto: "Pedido entregue.", tipo: "sucesso" };
  if (pedido.status === STATUS.cancelado) return { texto: "Pedido cancelado.", tipo: "cancelado" };
  if (pedido.pagamento?.metodo === "boleto") return { texto: "Aguardando o pagamento do boleto.", tipo: "pendente" };
  return { texto: "Pedido registrado! Falta só o pagamento.", tipo: "pendente" };
};

// Página de um pedido (RF07) com o pagamento (RF08).
// A rota usa o RotaCliente; o buscarPedido só devolve pedidos do próprio cliente.
const PedidoPage = () => {
  const { id } = useParams();
  const { usuario } = useSessao();
  const [pedido, setPedido] = useState(undefined); // undefined = carregando
  const [erro, setErro] = useState("");
  const [erroCancelar, setErroCancelar] = useState("");
  const [pagando, setPagando] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  useEffect(() => {
    let ignorar = false;
    buscarPedido(id, usuario.id)
      .then((encontrado) => {
        if (!ignorar) setPedido(encontrado ?? null);
      })
      .catch((erro) => {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar o pedido.");
      });
    return () => {
      ignorar = true;
    };
  }, [id, usuario.id]);

  // Busca de novo depois de pagar, gerar Pix/boleto ou cancelar
  const recarregar = async () => {
    const atualizado = await buscarPedido(id, usuario.id);
    setPedido(atualizado ?? null);
  };

  const cancelar = async () => {
    if (pagando || cancelando) return;
    if (!window.confirm(`Cancelar o pedido ${pedido.numero}? As peças voltam para o estoque.`)) return;

    setCancelando(true);
    setErroCancelar("");
    try {
      const resultado = await cancelarPedido(pedido.id, usuario.id);
      if (!resultado.ok) setErroCancelar(resultado.erro);
      await recarregar();
    } catch (falha) {
      console.error(falha);
      setErroCancelar("Não foi possível cancelar o pedido. Tente de novo.");
    } finally {
      setCancelando(false);
    }
  };

  if (erro) return <MensagemErro mensagem={erro} />;
  if (pedido === undefined) return <Carregando />;
  if (pedido === null) return <NaoEncontrada />;

  const pendente = pedido.status === STATUS.pendente;
  const topo = mensagemTopo(pedido);

  return (
    <article className="pedido">
      <header className="pedido__topo">
        {/* role="status": o leitor de tela anuncia quando o pagamento é aprovado */}
        <p className={`pedido__mensagem pedido__mensagem--${topo.tipo}`} role="status">
          {topo.texto}
        </p>
        <h1>Pedido {pedido.numero}</h1>
        <p>Feito em {formatarDataHora(pedido.criado_em)}</p>
        <p>
          Situação:{" "}
          <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
            {pedido.status}
          </span>
        </p>
        {pendente && (
          <p className="campo__dica">
            As peças ficam reservadas para você. Assim que o pagamento for aprovado, mandamos um
            e-mail para {usuario.email}.
          </p>
        )}
      </header>

      {pendente && (
        <section className="checkout__secao" aria-labelledby="titulo-pagamento">
          <h2 id="titulo-pagamento">Pagamento de {formatarPreco(pedido.total)}</h2>
          <PagamentoPedido
            pedido={pedido}
            usuarioId={usuario.id}
            onAtualizado={recarregar}
            onOcupado={setPagando}
          />
        </section>
      )}

      {/* RF13: depois de enviado, o cliente vê o código de rastreio */}
      {pedido.rastreio && (
        <section className="checkout__secao" aria-labelledby="titulo-rastreio">
          <h2 id="titulo-rastreio">Rastreio</h2>
          <p>
            Código de rastreio: <strong className="pedido__rastreio">{pedido.rastreio}</strong>
          </p>
        </section>
      )}

      {/* pago_em existe: o pagamento foi aprovado (mesmo que o pedido já tenha andado) */}
      {pedido.pagamento?.pago_em && (
        <section className="checkout__secao" aria-labelledby="titulo-pagamento">
          <h2 id="titulo-pagamento">Pagamento</h2>
          <dl className="pedido__dados">
            <dt>Forma</dt>
            <dd>{descreverPagamento(pedido.pagamento)}</dd>
            <dt>Aprovado em</dt>
            <dd>{formatarDataHora(pedido.pagamento.pago_em)}</dd>
            {pedido.pagamento.autorizacao && (
              <>
                <dt>Autorização</dt>
                <dd>{pedido.pagamento.autorizacao}</dd>
              </>
            )}
          </dl>
          {pedido.status === STATUS.pago && (
            <p>
              Agora vamos separar as suas peças. O prazo de entrega começa a contar a partir de hoje.
            </p>
          )}
        </section>
      )}

      {pedido.status === STATUS.cancelado && (
        <p className="resumo__alerta">
          Este pedido foi cancelado
          {pedido.cancelado_por === "loja" ? " pela loja" : ""} em{" "}
          {formatarDataHora(pedido.cancelado_em)}.
          {pedido.motivo_cancelamento && ` Motivo: ${pedido.motivo_cancelamento}`}{" "}
          {/* estorno: o pedido já estava pago quando a loja cancelou */}
          {pedido.estorno
            ? `O valor de ${formatarPreco(pedido.total)} será devolvido pela mesma forma de pagamento.`
            : "Nada foi cobrado."}{" "}
          As peças voltaram para o estoque.
        </p>
      )}

      {/* RF15: depois de entregue, o cliente pode pedir devolução ou garantia */}
      {pedido.status === STATUS.entregue && (
        <DevolucaoPedido pedido={pedido} usuarioId={usuario.id} onAtualizado={recarregar} />
      )}

      <section aria-labelledby="titulo-itens">
        <h2 id="titulo-itens">Itens</h2>
        <div className="tabela-wrapper">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Peça</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Preço unitário</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {pedido.itens.map((item) => (
                <tr key={item.peca_id}>
                  <td>
                    {item.nome} <span className="pedido__codigo">({item.codigo})</span>
                  </td>
                  <td>{item.quantidade}</td>
                  <td>{formatarPreco(item.preco)}</td>
                  <td>{formatarPreco(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="pedido__colunas">
        <section aria-labelledby="titulo-entrega">
          <h2 id="titulo-entrega">Entrega</h2>
          <p>{formatarEndereco(pedido.endereco)}</p>
          <p>
            {pedido.frete.nome}: chega em até {textoPrazo(pedido.frete.prazo_dias)} após o pagamento.
          </p>
          {/* RN-04 */}
          {pedido.chassi && !pedido.conferencia_chassi && (
            <p>
              Chassi informado: <strong>{pedido.chassi}</strong>. Nossa equipe vai conferir a
              compatibilidade antes do envio.
            </p>
          )}
          {/* RN-04: resultado da conferência feita pelo administrador (RF13) */}
          {pedido.conferencia_chassi?.confirmada === true && (
            <p>
              Chassi <strong>{pedido.chassi}</strong> conferido: compatibilidade confirmada. Se precisar
              devolver por incompatibilidade, o frete de devolução é por nossa conta.
            </p>
          )}
          {pedido.conferencia_chassi?.confirmada === false && (
            <p className="resumo__alerta">
              Chassi <strong>{pedido.chassi}</strong> conferido: a compatibilidade NÃO foi confirmada.{" "}
              {pedido.conferencia_chassi.observacao} Fale com o nosso atendimento.
            </p>
          )}
          {!pedido.chassi && (
            <p className="resumo__alerta">
              Chassi não informado: o frete de devolução por erro de aplicação fica com o comprador.
            </p>
          )}
        </section>

        <section className="resumo" aria-labelledby="titulo-valores">
          <h2 id="titulo-valores">Valores</h2>
          <dl className="resumo__valores">
            <dt>Subtotal</dt>
            <dd>{formatarPreco(pedido.subtotal)}</dd>
            {/* RF09: desconto do cupom ou vale-presente usado no pedido */}
            {pedido.desconto > 0 && (
              <>
                <dt>Desconto ({pedido.cupom.codigo})</dt>
                <dd className="resumo__desconto">− {formatarPreco(pedido.desconto)}</dd>
              </>
            )}
            <dt>Frete</dt>
            <dd>{formatarPreco(pedido.frete.valor)}</dd>
            <dt className="resumo__total">Total</dt>
            <dd className="resumo__total">{formatarPreco(pedido.total)}</dd>
          </dl>
        </section>
      </div>

      {erroCancelar && <MensagemErro mensagem={erroCancelar} />}

      <div className="caixa-centro__botoes">
        <Link to="/" className="botao botao--primario">
          Continuar comprando
        </Link>
        <Link to="/pedidos" className="botao botao--secundario">
          Meus pedidos
        </Link>
        {pendente && (
          <button
            type="button"
            className="botao botao--perigo"
            onClick={cancelar}
            disabled={pagando || cancelando}
          >
            {cancelando ? "Cancelando..." : "Cancelar pedido"}
          </button>
        )}
      </div>
    </article>
  );
};

export default PedidoPage;
