import { useCallback, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { listarSolicitacoes } from "../database/devolucoes";
import { useSessao } from "../context/useSessao";
import useCarregar from "../hooks/useCarregar";
import { MOTIVOS, STATUS_SOLICITACAO, tipoDaSolicitacao } from "../utils/devolucoes";
import { formatarDataCurta } from "../utils/formatarData";

// RF15: todas as solicitações de devolução e garantia, com filtro por situação.
// A análise (aprovar, recusar, concluir) fica na página do pedido.
const GerenciarDevolucoes = () => {
  const { usuario } = useSessao();
  // Abre mostrando o que precisa de resposta
  const [situacao, setSituacao] = useState(STATUS_SOLICITACAO.analise);

  const buscar = useCallback(() => listarSolicitacoes(usuario.id), [usuario.id]);
  const {
    dados: solicitacoes,
    carregando,
    erro,
  } = useCarregar(buscar, "Não foi possível carregar as solicitações.");

  if (erro) return <MensagemErro mensagem={erro} />;
  if (carregando) return <Carregando />;

  const contar = (status) => solicitacoes.filter((s) => s.status === status).length;
  const visiveis = solicitacoes.filter((s) => situacao === "" || s.status === situacao);

  return (
    <>
      <CabecalhoPagina
        titulo="Devoluções e garantia"
        subtitulo="Solicitações dos clientes em pedidos entregues."
      />

      <div className="gerenciar__barra">
        <div className="campo">
          <label htmlFor="devolucoes-situacao">Situação</label>
          <select
            id="devolucoes-situacao"
            value={situacao}
            onChange={(evento) => setSituacao(evento.target.value)}
          >
            <option value="">Todas ({solicitacoes.length})</option>
            {Object.values(STATUS_SOLICITACAO).map((status) => (
              <option key={status} value={status}>
                {status} ({contar(status)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {visiveis.length === 0 ? (
        <p className="grade-vazia" role="status">
          Nenhuma solicitação nesta situação.
        </p>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela gerenciar__tabela">
            <caption>
              {visiveis.length === 1 ? "1 solicitação" : `${visiveis.length} solicitações`}, da mais
              nova para a mais antiga
            </caption>
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Aberta em</th>
                <th scope="col">Cliente</th>
                <th scope="col">Motivo</th>
                <th scope="col">Situação</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((s) => (
                <tr key={`${s.pedido_id}-${s.id}`}>
                  <td>
                    {/* #devolucoes: abre a página do pedido já na parte da devolução */}
                    <Link to={`/admin/pedidos/${s.pedido_id}#devolucoes`}>{s.pedido_numero}</Link>
                  </td>
                  <td>{formatarDataCurta(s.aberta_em)}</td>
                  <td>{s.cliente_nome}</td>
                  {/* Só a primeira parte do motivo: "Defeito (garantia)" vira "Defeito" */}
                  <td>{MOTIVOS[s.motivo].split(" (")[0]}</td>
                  <td>
                    <span className={`selo selo--status selo--${tipoDaSolicitacao(s.status)}`}>
                      {s.status}
                    </span>
                  </td>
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

export default GerenciarDevolucoes;
