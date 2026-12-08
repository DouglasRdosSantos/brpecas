import { useState } from "react";
import AndamentoSolicitacao from "./AndamentoSolicitacao";
import MensagemErro from "./MensagemErro";
import { abrirSolicitacao } from "../database/devolucoes";
import { lerAnexo } from "../utils/arquivo";
import {
  MOTIVOS,
  TAMANHO_MAXIMO_ANEXO,
  fimDaGarantia,
  motivosDisponiveis,
  temSolicitacaoAberta,
  tipoDeAnexoValido,
  validarSolicitacao,
} from "../utils/devolucoes";

const formatarData = (data) => data.toLocaleDateString("pt-BR");

// Devolução e garantia na página do pedido do cliente (RF15).
// Mostra as solicitações já abertas (com o andamento) e o formulário para abrir uma nova.
const DevolucaoPedido = ({ pedido, usuarioId, onAtualizado }) => {
  const [abrindo, setAbrindo] = useState(false); // formulário aberto?
  const [motivo, setMotivo] = useState("");
  const [itens, setItens] = useState([]); // peca_id das peças marcadas
  const [descricao, setDescricao] = useState("");
  const [anexos, setAnexos] = useState({ nota_fiscal: null, comprovante_instalacao: null });
  const [erros, setErros] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");

  const solicitacoes = pedido.solicitacoes ?? [];
  const disponiveis = motivosDisponiveis(pedido);
  const podeAbrir = !temSolicitacaoAberta(pedido) && Object.values(disponiveis).some((m) => m.ok);

  const marcarItem = (id, marcado) => {
    setItens(marcado ? [...itens, id] : itens.filter((item) => item !== id));
  };

  // Lê o arquivo escolhido. Confere tipo e tamanho ANTES de ler (arquivo grande trava a tela).
  const escolherAnexo = async (campo, arquivo) => {
    setErros({ ...erros, [campo]: undefined });
    if (!arquivo) {
      setAnexos({ ...anexos, [campo]: null });
      return;
    }
    if (!tipoDeAnexoValido(arquivo.type)) {
      setErros({ ...erros, [campo]: "Envie uma foto (JPG, PNG) ou um PDF." });
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_ANEXO) {
      setErros({ ...erros, [campo]: "O arquivo passa de 3 MB." });
      return;
    }
    try {
      const anexo = await lerAnexo(arquivo);
      // Forma de função do setState: usa o valor mais novo (a leitura demora um pouco,
      // e o outro anexo pode ter sido escolhido nesse meio-tempo)
      setAnexos((atuais) => ({ ...atuais, [campo]: anexo }));
    } catch (falha) {
      console.error(falha);
      setErros({ ...erros, [campo]: "Não foi possível ler o arquivo." });
    }
  };

  const fechar = () => {
    setAbrindo(false);
    setMotivo("");
    setItens([]);
    setDescricao("");
    setAnexos({ nota_fiscal: null, comprovante_instalacao: null });
    setErros({});
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    const dados = { motivo, itens, descricao, anexos };

    // Confere na tela primeiro (resposta imediata); o banco confere de novo
    const errosTela = validarSolicitacao(dados, pedido);
    setErros(errosTela);
    if (Object.keys(errosTela).length > 0) return;

    setEnviando(true);
    try {
      const resultado = await abrirSolicitacao(usuarioId, pedido.id, dados);
      if (!resultado.ok) {
        setErros(resultado.erros);
        return;
      }
      fechar();
      setAviso("Solicitação enviada! Você recebe a resposta por e-mail.");
      await onAtualizado();
    } catch (falha) {
      console.error(falha);
      setErros({ geral: "Não foi possível enviar. Tente de novo." });
    } finally {
      setEnviando(false);
    }
  };

  const propsDeErro = (campo) => ({
    "aria-invalid": erros[campo] ? true : undefined,
    "aria-describedby": erros[campo] ? `erro-dev-${campo}` : undefined,
  });

  const mostrarErro = (campo) =>
    erros[campo] ? (
      <p id={`erro-dev-${campo}`} className="campo__erro">
        {erros[campo]}
      </p>
    ) : null;

  return (
    <section className="checkout__secao" aria-labelledby="titulo-devolucao">
      <h2 id="titulo-devolucao">Devolução e garantia</h2>

      {/* Prazos deste pedido: o cliente sabe até quando pode pedir cada coisa */}
      <ul className="devolucao__prazos">
        {Object.entries(disponiveis).map(([chave, info]) => (
          <li key={chave}>
            <strong>{MOTIVOS[chave]}:</strong>{" "}
            {info.ate
              ? `${info.ok ? "até" : "encerrado em"} ${formatarData(info.ate)}`
              : info.motivo}
          </li>
        ))}
      </ul>

      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      {solicitacoes.map((solicitacao) => (
        <AndamentoSolicitacao key={solicitacao.id} solicitacao={solicitacao} />
      ))}

      {temSolicitacaoAberta(pedido) && (
        <p className="campo__dica">
          Enquanto uma solicitação está em andamento, não dá para abrir outra neste pedido.
        </p>
      )}

      {podeAbrir && !abrindo && (
        <button type="button" className="botao botao--secundario" onClick={() => setAbrindo(true)}>
          Solicitar devolução ou garantia
        </button>
      )}

      {abrindo && (
        <form className="devolucao__form" onSubmit={enviar} noValidate>
          {erros.geral && <MensagemErro mensagem={erros.geral} />}

          <fieldset aria-describedby={erros.motivo ? "erro-dev-motivo" : undefined}>
            <legend>Motivo *</legend>
            {Object.entries(MOTIVOS).map(([chave, texto]) => (
              <label key={chave} className="campo campo--checkbox">
                <input
                  type="radio"
                  name="motivo"
                  value={chave}
                  checked={motivo === chave}
                  disabled={!disponiveis[chave].ok} // fora do prazo: não dá para escolher
                  onChange={() => setMotivo(chave)}
                />
                {texto}
                {!disponiveis[chave].ok && ` (${disponiveis[chave].motivo.toLowerCase()})`}
              </label>
            ))}
            {mostrarErro("motivo")}
          </fieldset>

          <fieldset aria-describedby={erros.itens ? "erro-dev-itens" : undefined}>
            <legend>Quais peças? *</legend>
            {pedido.itens.map((item) => {
              const fim = fimDaGarantia(pedido, item);
              return (
                <label key={item.peca_id} className="campo campo--checkbox">
                  <input
                    type="checkbox"
                    checked={itens.includes(item.peca_id)}
                    onChange={(evento) => marcarItem(item.peca_id, evento.target.checked)}
                  />
                  {item.quantidade} × {item.nome}
                  {/* Na garantia, mostra até quando cada peça está coberta */}
                  {motivo === "defeito" && fim && ` · garantia até ${formatarData(fim)}`}
                </label>
              );
            })}
            {mostrarErro("itens")}
          </fieldset>

          <div className="campo">
            <label htmlFor="devolucao-descricao">
              Descreva o problema {motivo === "arrependimento" ? "(opcional)" : "*"}
            </label>
            <textarea
              id="devolucao-descricao"
              rows={3}
              value={descricao}
              onChange={(evento) => setDescricao(evento.target.value)}
              {...propsDeErro("descricao")}
            />
            {mostrarErro("descricao")}
          </div>

          {/* RN-06: garantia só com nota fiscal e comprovante de instalação */}
          {motivo === "defeito" && (
            <>
              <p className="aviso-simulacao">
                A garantia do fabricante vale para peças instaladas por profissional qualificado.
                Anexe a <strong>nota fiscal</strong> e o <strong>comprovante da instalação</strong>{" "}
                (foto ou PDF, até 3 MB cada).
              </p>
              <div className="campo">
                <label htmlFor="anexo-nota">Nota fiscal *</label>
                <input
                  id="anexo-nota"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(evento) => escolherAnexo("nota_fiscal", evento.target.files[0])}
                  {...propsDeErro("nota_fiscal")}
                />
                {mostrarErro("nota_fiscal")}
              </div>
              <div className="campo">
                <label htmlFor="anexo-instalacao">Comprovante de instalação *</label>
                <input
                  id="anexo-instalacao"
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(evento) =>
                    escolherAnexo("comprovante_instalacao", evento.target.files[0])
                  }
                  {...propsDeErro("comprovante_instalacao")}
                />
                {mostrarErro("comprovante_instalacao")}
              </div>
            </>
          )}

          <div className="caixa-centro__botoes">
            <button type="submit" className="botao botao--primario" disabled={enviando}>
              {enviando ? "Enviando..." : "Enviar solicitação"}
            </button>
            <button type="button" className="botao botao--secundario" onClick={fechar}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default DevolucaoPedido;
