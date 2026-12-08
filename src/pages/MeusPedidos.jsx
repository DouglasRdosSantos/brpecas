import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import { listarPedidosDoCliente } from "../database/pedidos";
import { STATUS } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarPreco } from "../utils/formatarPreco";
import { tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataCurta } from "../utils/formatarData";

// RF11: lista de pedidos do cliente, do mais recente ao mais antigo.
// O detalhe (itens, valores, endereço, pagamento e rastreio) fica na PedidoPage.

// Soma as unidades do pedido: 2 amortecedores + 1 filtro = "3 itens"
const textoItens = (pedido) => {
  const unidades = pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);
  return unidades === 1 ? "1 item" : `${unidades} itens`;
};

const MeusPedidos = () => {
  const { usuario } = useSessao();
  const [pedidos, setPedidos] = useState(undefined); // undefined = carregando
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ignorar = false;
    listarPedidosDoCliente(usuario.id)
      .then((lista) => {
        if (!ignorar) setPedidos(lista);
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setErro("Não foi possível carregar os seus pedidos.");
      });
    return () => {
      ignorar = true;
    };
  }, [usuario.id]);

  if (erro) return <MensagemErro mensagem={erro} />;
  if (pedidos === undefined) return <Carregando />;

  return (
    <>
      <CabecalhoPagina titulo="Meus pedidos" subtitulo="Do mais recente ao mais antigo." />

      {pedidos.length === 0 ? (
        <section className="caixa-centro">
          <p>Você ainda não fez nenhum pedido.</p>
          <Link to="/" className="botao botao--primario">
            Ver o catálogo
          </Link>
        </section>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela gerenciar__tabela">
            <caption>
              {pedidos.length === 1 ? "1 pedido" : `${pedidos.length} pedidos`}
            </caption>
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Data</th>
                <th scope="col">Itens</th>
                <th scope="col">Total</th>
                <th scope="col">Situação</th>
                <th scope="col">Rastreio</th>
              </tr>
            </thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td>
                    <Link to={`/pedidos/${pedido.id}`}>{pedido.numero}</Link>
                  </td>
                  <td>{formatarDataCurta(pedido.criado_em)}</td>
                  <td>{textoItens(pedido)}</td>
                  <td>{formatarPreco(pedido.total)}</td>
                  <td>
                    <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
                      {pedido.status}
                    </span>
                    {/* Atalho para quem ainda não pagou */}
                    {pedido.status === STATUS.pendente && (
                      <Link to={`/pedidos/${pedido.id}`} className="meus-pedidos__pagar">
                        Pagar<span className="sr-only"> o pedido {pedido.numero}</span>
                      </Link>
                    )}
                  </td>
                  <td>
                    {pedido.rastreio ? (
                      <span className="pedido__rastreio">{pedido.rastreio}</span>
                    ) : (
                      // O traço é só visual; o leitor de tela lê o texto escondido
                      <>
                        <span aria-hidden="true">–</span>
                        <span className="sr-only">Ainda não enviado</span>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default MeusPedidos;
