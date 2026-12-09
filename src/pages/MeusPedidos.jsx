import { useCallback } from "react";
import { Link, Navigate, Outlet, useMatch } from "react-router";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import Icone from "../componentes/Icone";
import { listarPedidosDoCliente } from "../database/pedidos";
import { useSessao } from "../context/useSessao";
import useCarregar from "../hooks/useCarregar";
import { formatarPreco } from "../utils/formatarPreco";
import { tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataCurta } from "../utils/formatarData";

// RF11: "Meus pedidos" no formato lista + detalhe (Tela 8 do protótipo).
// À esquerda, os pedidos do mais recente ao mais antigo; à direita, o pedido escolhido.
// O detalhe é a PedidoPage, desenhada no <Outlet /> (rota filha /pedidos/:id, no App.jsx).

// Soma as unidades do pedido: 2 amortecedores + 1 filtro = "3 itens"
const textoItens = (pedido) => {
  const unidades = pedido.itens.reduce((soma, item) => soma + item.quantidade, 0);
  return unidades === 1 ? "1 item" : `${unidades} itens`;
};

const MeusPedidos = () => {
  const { usuario } = useSessao();
  // Qual pedido está aberto à direita (null em /pedidos, sem pedido escolhido)
  const aberto = useMatch("/pedidos/:id")?.params.id ?? null;

  const buscar = useCallback(() => listarPedidosDoCliente(usuario.id), [usuario.id]);
  // recarregarLista vai para o detalhe: depois de um cancelamento, a lista se atualiza
  const {
    dados: pedidos,
    carregando,
    erro,
    recarregar: recarregarLista,
  } = useCarregar(buscar, "Não foi possível carregar os seus pedidos.");

  if (erro) return <MensagemErro mensagem={erro} />;
  if (carregando) return <Carregando />;

  if (pedidos.length === 0) {
    return (
      <section className="bloco caixa-centro">
        <span className="icone-redondo icone-redondo--azul">
          <Icone nome="caixa" tamanho={28} />
        </span>
        <h1>Meus pedidos</h1>
        <p>Você ainda não fez nenhum pedido.</p>
        <Link to="/catalogo" className="botao botao--primario">
          Ver o catálogo
        </Link>
      </section>
    );
  }

  // Abriu /pedidos sem escolher: mostra o mais recente
  if (!aberto) return <Navigate to={`/pedidos/${pedidos[0].id}`} replace />;

  return (
    <div className="meus-pedidos">
      <nav className="bloco meus-pedidos__lista" aria-labelledby="titulo-meus-pedidos">
        <h2 id="titulo-meus-pedidos">Meus pedidos</h2>
        <p className="campo__dica">Do mais recente ao mais antigo</p>
        <ul>
          {pedidos.map((pedido) => {
            const atual = String(pedido.id) === aberto;
            return (
              <li key={pedido.id}>
                <Link
                  to={`/pedidos/${pedido.id}`}
                  className={`pedido-resumo${atual ? " pedido-resumo--atual" : ""}`}
                  aria-current={atual ? "page" : undefined}
                >
                  <span className="pedido-resumo__linha">
                    <strong>{pedido.numero}</strong>
                    <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
                      {pedido.status}
                    </span>
                  </span>
                  <span className="pedido-resumo__linha pedido-resumo__info">
                    <span>
                      {formatarDataCurta(pedido.criado_em)} · {textoItens(pedido)}
                    </span>
                    <span>{formatarPreco(pedido.total)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="meus-pedidos__detalhe">
        {/* O detalhe recebe a função para atualizar esta lista (useOutletContext) */}
        <Outlet context={{ recarregarLista }} />
      </div>
    </div>
  );
};

export default MeusPedidos;
