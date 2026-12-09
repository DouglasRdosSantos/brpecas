import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { listarTodosPedidos } from "../database/gestaoPedidos";
import { STATUS } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarPreco } from "../utils/formatarPreco";
import { tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataCurta } from "../utils/formatarData";
import { normalizar } from "../utils/filtrarPecas";

// RF13: lista de todos os pedidos da loja, com filtro por situação.
// Clicar no número abre o pedido, onde ficam as ações (AdminPedido).

// Texto da coluna do chassi (RN-04)
const textoChassi = (pedido) => {
  if (!pedido.chassi) return "Não informado";
  if (!pedido.conferencia_chassi) return "A conferir";
  return pedido.conferencia_chassi.confirmada ? "Compatível" : "Não compatível";
};

const GerenciarPedidos = () => {
  const { usuario } = useSessao();
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [situacao, setSituacao] = useState(""); // "" = todas
  const [busca, setBusca] = useState("");

  useEffect(() => {
    listarTodosPedidos(usuario.id)
      .then(setPedidos)
      .catch((erro) => {
        console.error(erro);
        setErro("Não foi possível carregar os pedidos.");
      })
      .finally(() => setCarregando(false));
  }, [usuario.id]);

  // Quantos pedidos há em cada situação, para mostrar no filtro: "Pago (3)"
  const contar = (status) => pedidos.filter((pedido) => pedido.status === status).length;

  const termo = normalizar(busca);
  const visiveis = pedidos.filter(
    (pedido) =>
      (situacao === "" || pedido.status === situacao) &&
      (termo === "" ||
        normalizar(pedido.numero).includes(termo) ||
        normalizar(pedido.cliente_nome).includes(termo))
  );

  if (carregando) return <Carregando />;

  return (
    <>
      <CabecalhoPagina
        titulo="Gerenciar pedidos"
        subtitulo="Acompanhe os pedidos, mude a situação, informe o rastreio e confira o chassi."
      />

      {erro && <MensagemErro mensagem={erro} />}

      <div className="gerenciar__barra">
        <div className="campo gerenciar__busca">
          <label htmlFor="pedidos-busca">Buscar por número ou cliente</label>
          <input
            id="pedidos-busca"
            type="search"
            placeholder="Ex.: BR-000007 ou Maria"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="pedidos-situacao">Situação</label>
          <select
            id="pedidos-situacao"
            value={situacao}
            onChange={(evento) => setSituacao(evento.target.value)}
          >
            <option value="">Todas ({pedidos.length})</option>
            {/* Object.values: a lista de situações vem do mesmo lugar que o resto do sistema usa */}
            {Object.values(STATUS).map((status) => (
              <option key={status} value={status}>
                {status} ({contar(status)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="grade-vazia" role="status">
          Nenhum pedido encontrado.
        </p>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela gerenciar__tabela">
            <caption>
              {visiveis.length === 1 ? "1 pedido" : `${visiveis.length} pedidos`}, do mais novo para o
              mais antigo
            </caption>
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Data</th>
                <th scope="col">Cliente</th>
                <th scope="col">Total</th>
                <th scope="col">Situação</th>
                <th scope="col">Chassi (RN-04)</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((pedido) => (
                <tr key={pedido.id}>
                  <td>
                    <Link to={`/admin/pedidos/${pedido.id}`}>{pedido.numero}</Link>
                  </td>
                  <td>{formatarDataCurta(pedido.criado_em)}</td>
                  <td>{pedido.cliente_nome}</td>
                  <td>{formatarPreco(pedido.total)}</td>
                  <td>
                    <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
                      {pedido.status}
                    </span>
                  </td>
                  <td>{textoChassi(pedido)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p>
        <Link to="/admin">Voltar ao painel</Link>
      </p>
    </>
  );
};

export default GerenciarPedidos;
