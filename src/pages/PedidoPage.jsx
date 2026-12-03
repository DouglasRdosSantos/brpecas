import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import NaoEncontrada from "../components/NaoEncontrada";
import { buscarPedido } from "../database/pedidos";
import { useSessao } from "../context/useSessao";
import { formatarEndereco } from "../utils/formatarEndereco";
import { textoPrazo } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";

// Página de um pedido: aparece logo depois de confirmar a compra (RF07).
// A rota usa o RotaCliente; o buscarPedido só devolve pedidos do próprio cliente.
const PedidoPage = () => {
  const { id } = useParams();
  const { usuario } = useSessao();
  const [pedido, setPedido] = useState(undefined); // undefined = carregando
  const [erro, setErro] = useState("");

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

  if (erro) return <MensagemErro mensagem={erro} />;
  if (pedido === undefined) return <Carregando />;
  if (pedido === null) return <NaoEncontrada />;

  const data = new Date(pedido.criado_em).toLocaleString("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  });

  return (
    <article className="pedido">
      <header className="pedido__topo">
        <p className="pedido__sucesso" role="status">
          Pedido registrado!
        </p>
        <h1>Pedido {pedido.numero}</h1>
        <p>Feito em {data}</p>
        <p>
          Situação: <span className="selo selo--status">{pedido.status}</span>
        </p>
        <p className="campo__dica">
          Enviamos a confirmação para {usuario.email}. Você vai receber outro e-mail quando o
          pagamento for confirmado.
        </p>
      </header>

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
          {pedido.chassi ? (
            <p>
              Chassi informado: <strong>{pedido.chassi}</strong>. Nossa equipe vai conferir a
              compatibilidade antes do envio.
            </p>
          ) : (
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
            <dt>Frete</dt>
            <dd>{formatarPreco(pedido.frete.valor)}</dd>
            <dt className="resumo__total">Total</dt>
            <dd className="resumo__total">{formatarPreco(pedido.total)}</dd>
          </dl>
        </section>
      </div>

      <Link to="/" className="botao botao--primario">
        Continuar comprando
      </Link>
    </article>
  );
};

export default PedidoPage;
