import { useEffect, useRef, useState } from "react";
import FormCartao from "./FormCartao";
import MensagemErro from "./MensagemErro";
import {
  gerarBoleto,
  gerarPix,
  pagarComCartao,
  pagarComCarteira,
  simularPagamentoRecebido,
} from "../database/pagamentos";
import { listarCartoes } from "../database/cartoes";
import { CARTEIRAS } from "../utils/gatewaySimulado";
import { formatarPreco } from "../utils/formatarPreco";

const METODOS = [
  { id: "cartao", nome: "Cartão de crédito" },
  { id: "pix", nome: "Pix" },
  { id: "boleto", nome: "Boleto" },
  { id: "carteira", nome: "Carteira digital" },
];

const formatarHora = (ms) => new Date(ms).toLocaleTimeString("pt-BR", { timeStyle: "short" });
const formatarData = (ms) => new Date(ms).toLocaleDateString("pt-BR");

// Escolha da forma de pagamento e pagamento de um pedido pendente (RF08).
// onAtualizado(): avisa a página para buscar o pedido de novo no banco.
// onOcupado(true/false): avisa a página que há um pagamento em andamento (trava o "Cancelar").
const PagamentoPedido = ({ pedido, usuarioId, onAtualizado, onOcupado }) => {
  const [metodo, setMetodo] = useState(pedido.pagamento?.metodo ?? "cartao");
  const [carteira, setCarteira] = useState(CARTEIRAS[0]);
  const [processando, setProcessando] = useState(false);
  const [progresso, setProgresso] = useState("");
  const [erro, setErro] = useState("");
  const [copiado, setCopiado] = useState("");
  // O useRef muda NA HORA (o useState só muda na próxima renderização).
  // Assim, um segundo clique rápido já encontra "true" e não paga duas vezes (RF08, RNF08).
  const ocupado = useRef(false);

  // Cartões salvos na conta (RF10). null = ainda carregando.
  const [cartoes, setCartoes] = useState(null);
  useEffect(() => {
    let ignorar = false; // a tela saiu antes de o banco responder: não mexe mais no estado
    listarCartoes(usuarioId)
      .then((lista) => {
        if (!ignorar) setCartoes(lista);
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setCartoes([]); // sem os salvos, ainda dá para pagar com cartão novo
      });
    return () => {
      ignorar = true;
    };
  }, [usuarioId]);

  const pix = pedido.pagamento?.metodo === "pix" ? pedido.pagamento : null;
  const boleto = pedido.pagamento?.metodo === "boleto" ? pedido.pagamento : null;

  // "Relógio" da tela: confere a cada 15 segundos se o código Pix já expirou.
  // (Chamar Date.now() direto no meio da renderização daria resultados instáveis.)
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    if (!pix) return undefined;
    const relogio = setInterval(() => setAgora(Date.now()), 15000);
    return () => clearInterval(relogio);
  }, [pix]);
  const pixValido = pix && agora < pix.expira_em;

  // Roda uma ação de pagamento mostrando o progresso e travando os botões
  const executar = async (acao, textoProgresso) => {
    if (ocupado.current) return undefined;
    ocupado.current = true;
    onOcupado?.(true);
    setProcessando(true);
    setErro("");
    setCopiado("");
    setProgresso(textoProgresso);

    let resultado;
    try {
      resultado = await acao();
      if (!resultado.ok) setErro(resultado.erro);
      await onAtualizado(resultado.ok);
    } catch (falha) {
      console.error(falha);
      resultado = { ok: false };
      setErro("Algo deu errado e nada foi cobrado. Seu pedido continua aguardando pagamento.");
    } finally {
      ocupado.current = false;
      onOcupado?.(false);
      setProcessando(false);
      setProgresso("");
    }
    return resultado;
  };

  const copiar = async (texto, nome) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(`${nome} copiado.`);
    } catch {
      setCopiado("Não foi possível copiar. Selecione o texto e copie à mão.");
    }
  };

  return (
    <div className="pagamento">
      <fieldset className="opcoes" disabled={processando}>
        <legend>Forma de pagamento</legend>
        {METODOS.map((opcao) => (
          <label key={opcao.id} className="opcao">
            <input
              type="radio"
              name="metodo"
              value={opcao.id}
              checked={metodo === opcao.id}
              onChange={() => {
                setMetodo(opcao.id);
                setErro("");
              }}
            />
            {opcao.nome}
          </label>
        ))}
      </fieldset>

      {erro && <MensagemErro mensagem={erro} />}

      {/* Progresso: fica sempre na tela (vazio) para o leitor de tela anunciar quando mudar */}
      <div className="processando" role="status">
        {progresso && (
          <>
            <span className="carregando__circulo" aria-hidden="true"></span>
            <span>{progresso}</span>
          </>
        )}
      </div>

      {metodo === "cartao" && cartoes && (
        <FormCartao
          total={pedido.total}
          cartoesSalvos={cartoes}
          processando={processando}
          onPagar={(dados) =>
            executar(
              () => pagarComCartao(pedido.id, usuarioId, dados),
              "Processando o pagamento com a operadora. Não feche esta página..."
            )
          }
        />
      )}

      {metodo === "pix" && (
        <div className="pagamento__painel">
          {pixValido ? (
            <>
              <p>
                Copie o código abaixo e pague no aplicativo do seu banco, na opção <strong>Pix copia e
                cola</strong>. O código vale até as <strong>{formatarHora(pix.expira_em)}</strong>.
              </p>
              <label htmlFor="pix-codigo">Código Pix</label>
              <textarea id="pix-codigo" className="pagamento__codigo" readOnly rows={3} value={pix.codigo} />
              <div className="caixa-centro__botoes">
                <button type="button" className="botao botao--primario" onClick={() => copiar(pix.codigo, "Código Pix")}>
                  Copiar código
                </button>
                <button
                  type="button"
                  className="botao botao--secundario"
                  disabled={processando}
                  onClick={() => executar(() => simularPagamentoRecebido(pedido.id, usuarioId), "Confirmando o Pix...")}
                >
                  Simular Pix pago (teste)
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {pix ? "O código Pix anterior expirou. " : ""}O pagamento por Pix é aprovado na hora. O
                código vale por 30 minutos.
              </p>
              <button
                type="button"
                className="botao botao--destaque"
                disabled={processando}
                onClick={() => executar(() => gerarPix(pedido.id, usuarioId), "Gerando o código Pix...")}
              >
                Gerar código Pix de {formatarPreco(pedido.total)}
              </button>
            </>
          )}
        </div>
      )}

      {metodo === "boleto" && (
        <div className="pagamento__painel">
          {boleto ? (
            <>
              <p>
                Pague até <strong>{formatarData(boleto.vencimento)}</strong> em qualquer banco ou lotérica.
                A confirmação leva até 3 dias úteis; as peças são separadas depois disso.
              </p>
              <label htmlFor="boleto-linha">Linha digitável</label>
              <input id="boleto-linha" className="pagamento__codigo" readOnly value={boleto.linha_digitavel} />
              <div className="caixa-centro__botoes">
                <button
                  type="button"
                  className="botao botao--primario"
                  onClick={() => copiar(boleto.linha_digitavel.replace(/\D/g, ""), "Linha digitável")}
                >
                  Copiar linha digitável
                </button>
                <button
                  type="button"
                  className="botao botao--secundario"
                  disabled={processando}
                  onClick={() => executar(() => simularPagamentoRecebido(pedido.id, usuarioId), "Confirmando o boleto...")}
                >
                  Simular boleto pago (teste)
                </button>
              </div>
            </>
          ) : (
            <>
              <p>O boleto vence em 3 dias. A confirmação do pagamento leva até 3 dias úteis.</p>
              <button
                type="button"
                className="botao botao--destaque"
                disabled={processando}
                onClick={() => executar(() => gerarBoleto(pedido.id, usuarioId), "Gerando o boleto...")}
              >
                Gerar boleto de {formatarPreco(pedido.total)}
              </button>
            </>
          )}
        </div>
      )}

      {metodo === "carteira" && (
        <div className="pagamento__painel">
          <fieldset className="opcoes" disabled={processando}>
            <legend>Carteira</legend>
            {CARTEIRAS.map((nome) => (
              <label key={nome} className="opcao">
                <input
                  type="radio"
                  name="carteira"
                  checked={carteira === nome}
                  onChange={() => setCarteira(nome)}
                />
                {nome}
              </label>
            ))}
          </fieldset>
          <p className="campo__dica">
            Simulação: numa loja real, abriria a janela da carteira para você confirmar.
          </p>
          <button
            type="button"
            className="botao botao--destaque"
            disabled={processando}
            onClick={() =>
              executar(() => pagarComCarteira(pedido.id, usuarioId, carteira), `Aguardando a confirmação no ${carteira}...`)
            }
          >
            Pagar {formatarPreco(pedido.total)} com {carteira}
          </button>
        </div>
      )}

      <p className="caixa-centro__status" role="status">
        {copiado}
      </p>
    </div>
  );
};

export default PagamentoPedido;
