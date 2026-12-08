import { MOTIVOS, tipoDaSolicitacao } from "../utils/devolucoes";
import { formatarDataHora } from "../utils/formatarPedido";
import { formatarTamanho } from "../utils/arquivo";

// Mostra uma solicitação de devolução ou garantia e o seu andamento (RF15).
// Usado na página do pedido do cliente e na do administrador.
// mostrarAnexos: só o admin baixa a nota fiscal e o comprovante.
const AndamentoSolicitacao = ({ solicitacao, mostrarAnexos = false }) => {
  const anexos = solicitacao.anexos
    ? [
        ["Nota fiscal", solicitacao.anexos.nota_fiscal],
        ["Comprovante de instalação", solicitacao.anexos.comprovante_instalacao],
      ]
    : [];

  return (
    <article className="solicitacao">
      <header className="solicitacao__topo">
        <h3>
          Solicitação {solicitacao.id}: {MOTIVOS[solicitacao.motivo]}
        </h3>
        <span className={`selo selo--status selo--${tipoDaSolicitacao(solicitacao.status)}`}>
          {solicitacao.status}
        </span>
      </header>

      <p>
        Peças:{" "}
        {solicitacao.itens.map((item) => `${item.quantidade} × ${item.nome} (${item.codigo})`).join("; ")}
      </p>
      {solicitacao.descricao && <p>Descrição do cliente: {solicitacao.descricao}</p>}

      {solicitacao.frete_pago_por && (
        <p>
          <strong>Frete da devolução:</strong>{" "}
          {solicitacao.frete_pago_por === "loja" ? "por conta da loja" : "por conta do cliente"}
        </p>
      )}

      {mostrarAnexos && anexos.length > 0 && (
        <ul className="solicitacao__anexos">
          {anexos.map(([rotulo, anexo]) => (
            <li key={rotulo}>
              {/* download: o navegador baixa o arquivo guardado no banco */}
              <a href={anexo.dados} download={anexo.nome}>
                Baixar {rotulo.toLowerCase()}
              </a>{" "}
              ({anexo.nome}, {formatarTamanho(anexo.tamanho)})
            </li>
          ))}
        </ul>
      )}

      {/* Linha do tempo: cada passo com data e o texto que a loja escreveu */}
      <ol className="solicitacao__andamento" aria-label="Andamento">
        {solicitacao.andamento.map((passo, indice) => (
          <li key={`${passo.em}-${indice}`}>
            <strong>{passo.status}</strong> · {formatarDataHora(passo.em)}
            <br />
            {passo.texto}
          </li>
        ))}
      </ol>
    </article>
  );
};

export default AndamentoSolicitacao;
