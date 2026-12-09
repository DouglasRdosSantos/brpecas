import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import EtapasCompra from "../componentes/EtapasCompra";
import Icone from "../componentes/Icone";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NaoEncontrada from "../componentes/NaoEncontrada";
import PagamentoPedido from "../componentes/PagamentoPedido";
import { buscarPedido } from "../database/pedidos";
import { STATUS } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarPreco } from "../utils/formatarPreco";
import { formatarDataHora } from "../utils/formatarData";

// RF08: pagamento do pedido, a 4ª etapa da compra (Telas 6 e 7 do protótipo).
// O pedido já existe (foi criado no checkout como "Pendente de pagamento").
// Quando o pagamento é aprovado (ou o pedido deixa de estar pendente),
// o cliente vai para a página do pedido, que faz o papel da "Confirmação".
const Pagamento = () => {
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
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setErro("Não foi possível carregar o pedido.");
      });
    return () => {
      ignorar = true;
    };
  }, [id, usuario.id]);

  // Busca de novo depois de pagar ou de gerar o Pix/boleto
  const recarregar = async () => {
    const atualizado = await buscarPedido(id, usuario.id);
    setPedido(atualizado ?? null);
  };

  if (erro) return <MensagemErro mensagem={erro} />;
  if (pedido === undefined) return <Carregando />;
  if (pedido === null) return <NaoEncontrada />;

  // Já pago ou cancelado: não há o que pagar aqui
  if (pedido.status !== STATUS.pendente) {
    return <Navigate to={`/pedidos/${pedido.id}`} replace />;
  }

  const unidades = pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <>
      <EtapasCompra atual={4} />

      <div className="checkout">
        <div className="checkout__etapas">
          <header className="pagamento-topo">
            <p className="pagamento-topo__pedido">
              Pedido nº {pedido.numero} gerado · {formatarDataHora(pedido.criado_em)}
            </p>
            <h1>Falta pouco! Finalize o pagamento</h1>
            <span className="selo selo--pendente">
              <Icone nome="relogio" tamanho={14} /> {STATUS.pendente}
            </span>
          </header>

          <PagamentoPedido pedido={pedido} usuarioId={usuario.id} onAtualizado={recarregar} />

          <p className="aviso aviso--alerta">
            <Icone nome="alerta" tamanho={20} />
            <span>
              O pedido fica como <strong>Pendente de pagamento</strong> até a confirmação. As peças
              ficam reservadas para você enquanto isso.
            </span>
          </p>
          <p className="pagamento__nota">
            <Icone nome="email" tamanho={16} /> Você recebe a confirmação por e-mail em{" "}
            {usuario.email} assim que o pagamento for aprovado.
          </p>
        </div>

        <aside className="bloco resumo" aria-labelledby="titulo-resumo-pagamento">
          <h2 id="titulo-resumo-pagamento">Resumo do pedido</h2>
          <ul className="resumo__itens">
            {pedido.itens.map((item) => (
              <li key={item.peca_id}>
                <span>
                  {item.quantidade} × {item.nome}
                </span>
                <span>{formatarPreco(item.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="resumo__linhas">
            <div>
              <dt>
                Subtotal ({unidades} {unidades === 1 ? "unidade" : "unidades"})
              </dt>
              <dd>{formatarPreco(pedido.subtotal)}</dd>
            </div>
            {pedido.desconto > 0 && (
              <div>
                <dt>Cupom {pedido.cupom.codigo}</dt>
                <dd className="resumo__desconto">− {formatarPreco(pedido.desconto)}</dd>
              </div>
            )}
            <div>
              <dt>Frete ({pedido.frete.nome})</dt>
              <dd>{formatarPreco(pedido.frete.valor)}</dd>
            </div>
            <div>
              <dt>Chassi</dt>
              <dd className={pedido.chassi ? "resumo__ok" : "resumo__depois"}>
                {pedido.chassi ? "informado" : "não informado"}
              </dd>
            </div>
            <div className="resumo__total">
              <dt>Total</dt>
              <dd>{formatarPreco(pedido.total)}</dd>
            </div>
          </dl>
          <p className="resumo__seguro">
            <Icone nome="cadeado" tamanho={16} /> Ambiente seguro · dados protegidos pela LGPD
          </p>
          <Link to={`/pedidos/${pedido.id}`} className="resumo__voltar">
            Ver o pedido ou cancelar
          </Link>
        </aside>
      </div>
    </>
  );
};

export default Pagamento;
