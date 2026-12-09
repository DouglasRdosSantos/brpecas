import { useState } from "react";
import AndamentoSolicitacao from "./AndamentoSolicitacao";
import MensagemErro from "./MensagemErro";
import { analisarSolicitacao, concluirSolicitacao } from "../database/devolucoes";
import { STATUS_SOLICITACAO, freteSugerido } from "../utils/devolucoes";

// Uma solicitação de devolução/garantia vista pelo administrador (RF15):
// ver os dados e anexos, aprovar ou recusar (decidindo o frete pela RN-04) e concluir.
const AnaliseSolicitacao = ({ pedido, solicitacao, adminId, onAtualizado }) => {
  const sugestao = freteSugerido(solicitacao.motivo, pedido);
  const [fretePagoPor, setFretePagoPor] = useState(sugestao.quem); // já vem com a sugestão
  const [resposta, setResposta] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const executar = async (acao) => {
    setOcupado(true);
    setErro("");
    try {
      const resultado = await acao();
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      setResposta("");
      await onAtualizado();
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  const decidir = (aprovar) => {
    if (!aprovar && !window.confirm("Recusar esta solicitação? O cliente recebe o motivo por e-mail.")) {
      return;
    }
    executar(() =>
      analisarSolicitacao(adminId, pedido.id, solicitacao.id, { aprovar, fretePagoPor, resposta })
    );
  };

  const concluir = (evento) => {
    evento.preventDefault();
    executar(() => concluirSolicitacao(adminId, pedido.id, solicitacao.id, resposta));
  };

  // id único por solicitação: a página pode ter várias, e os ids do HTML não podem repetir
  const id = (nome) => `sol-${solicitacao.id}-${nome}`;
  const emAnalise = solicitacao.status === STATUS_SOLICITACAO.analise;
  const aprovada = solicitacao.status === STATUS_SOLICITACAO.aprovada;

  return (
    <div className="analise">
      <AndamentoSolicitacao solicitacao={solicitacao} mostrarAnexos />

      {emAnalise && (
        // Sem onSubmit: são dois botões (aprovar e recusar) com ações diferentes
        <div className="admin-pedido__form">
          <fieldset>
            <legend>Quem paga o frete da devolução?</legend>
            <p className="campo__dica">
              Sugestão: <strong>{sugestao.quem === "loja" ? "a loja" : "o cliente"}</strong>.{" "}
              {sugestao.porque}
            </p>
            {[
              ["loja", "A loja"],
              ["cliente", "O cliente"],
            ].map(([valor, texto]) => (
              <label key={valor} className="campo campo--checkbox">
                <input
                  type="radio"
                  name={id("frete")}
                  value={valor}
                  checked={fretePagoPor === valor}
                  onChange={() => setFretePagoPor(valor)}
                />
                {texto}
              </label>
            ))}
          </fieldset>

          <div className="campo">
            <label htmlFor={id("resposta")}>Resposta para o cliente *</label>
            <textarea
              id={id("resposta")}
              rows={3}
              value={resposta}
              onChange={(evento) => setResposta(evento.target.value)}
              aria-describedby={id("resposta-dica")}
            />
            <p id={id("resposta-dica")} className="campo__dica">
              Aprovando: como e para onde enviar a peça. Recusando: o motivo da recusa.
            </p>
          </div>

          {erro && <MensagemErro mensagem={erro} />}

          <div className="caixa-centro__botoes">
            <button
              type="button"
              className="botao botao--primario"
              disabled={ocupado}
              onClick={() => decidir(true)}
            >
              Aprovar
            </button>
            <button
              type="button"
              className="botao botao--perigo"
              disabled={ocupado}
              onClick={() => decidir(false)}
            >
              Recusar
            </button>
          </div>
        </div>
      )}

      {aprovada && (
        <form className="admin-pedido__form" onSubmit={concluir}>
          <div className="campo">
            <label htmlFor={id("conclusao")}>O que foi feito? *</label>
            <textarea
              id={id("conclusao")}
              rows={2}
              value={resposta}
              onChange={(evento) => setResposta(evento.target.value)}
              placeholder="Ex.: peça recebida e trocada por uma nova; ou reembolso de R$ 129,90."
            />
          </div>
          {erro && <MensagemErro mensagem={erro} />}
          <button type="submit" className="botao botao--primario" disabled={ocupado}>
            Concluir solicitação
          </button>
        </form>
      )}
    </div>
  );
};

export default AnaliseSolicitacao;
