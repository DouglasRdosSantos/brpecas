import { useEffect, useRef, useState } from "react";
import FormCartao from "./FormCartao";
import MensagemErro from "./MensagemErro";
import Icone from "./Icone";
import { CodigoBarrasIlustrativo, QrCodeIlustrativo } from "./DesenhoCodigo";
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
import { formatarDia, formatarHora } from "../utils/formatarData";

// Formas de pagamento, em cartões com ícone e uma linha de explicação (protótipo, Tela 6)
const METODOS = [
  { id: "cartao", nome: "Cartão de crédito", texto: "Visa, Mastercard, Elo", icone: "cartao" },
  { id: "pix", nome: "Pix", texto: "QR Code ou copia e cola", icone: "raio" },
  { id: "boleto", nome: "Boleto bancário", texto: "Linha digitável e impressão", icone: "arquivo" },
  { id: "carteira", nome: "Carteira digital", texto: CARTEIRAS.join(", "), icone: "carteira" },
];

// Escolha da forma de pagamento e pagamento de um pedido pendente (RF08), Telas 6 e 7.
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

  // Botão de teste: numa loja real, quem avisa que o Pix/boleto foi pago é o banco
  const simularPago = (texto) =>
    executar(() => simularPagamentoRecebido(pedido.id, usuarioId), texto);

  return (
    <div className="pagamento">
      <fieldset className="metodos" disabled={processando}>
        <legend className="pagamento__legenda">Forma de pagamento</legend>
        {METODOS.map((opcao) => (
          <label key={opcao.id} className="opcao-cartao metodo">
            <input
              type="radio"
              name="metodo"
              className="sr-only"
              value={opcao.id}
              checked={metodo === opcao.id}
              onChange={() => {
                setMetodo(opcao.id);
                setErro("");
              }}
            />
            <span className="opcao-cartao__icone">
              <Icone nome={opcao.icone} tamanho={22} />
            </span>
            <span className="opcao-cartao__texto">
              <strong>{opcao.nome}</strong>
              {opcao.texto}
            </span>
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
        <div className="bloco pagamento__painel">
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
        </div>
      )}

      {metodo === "pix" && (
        <section className="bloco pagamento__painel" aria-labelledby="titulo-pix">
          <h2 id="titulo-pix" className="pagamento__titulo">
            <Icone nome="raio" tamanho={22} /> Pagar com Pix
          </h2>
          {pixValido ? (
            <>
              <div className="pix">
                <QrCodeIlustrativo codigo={pix.codigo} />
                <div>
                  <ol className="pix__passos">
                    <li>Abra o aplicativo do seu banco e escolha Pix.</li>
                    <li>Aponte a câmera para o QR Code ou use o copia e cola.</li>
                    <li>Confira o valor e confirme o pagamento.</li>
                  </ol>
                  <p className="pix__valor">
                    Valor: <strong>{formatarPreco(pedido.total)}</strong>
                  </p>
                  <p className="campo__dica">
                    O código vale até as <strong>{formatarHora(pix.expira_em)}</strong>.
                  </p>
                </div>
              </div>
              <label htmlFor="pix-codigo">Pix copia e cola</label>
              <textarea
                id="pix-codigo"
                className="pagamento__codigo"
                readOnly
                rows={3}
                value={pix.codigo}
              />
              <div className="pagamento__botoes">
                <button
                  type="button"
                  className="botao botao--sucesso botao--grande"
                  onClick={() => copiar(pix.codigo, "Código Pix")}
                >
                  <Icone nome="copiar" tamanho={18} /> Copiar código Pix
                </button>
                <button
                  type="button"
                  className="botao botao--secundario"
                  disabled={processando}
                  onClick={() => simularPago("Confirmando o Pix...")}
                >
                  Simular Pix pago (teste)
                </button>
              </div>
              <p className="pagamento__nota">
                <Icone nome="atualizar" tamanho={16} /> Assim que o Pix for confirmado, o pedido
                muda para "Pago" e você recebe um e-mail.
              </p>
            </>
          ) : (
            <>
              <p>
                {pix ? "O código Pix anterior expirou. " : ""}O pagamento por Pix é aprovado na hora.
                O código vale por 30 minutos.
              </p>
              <button
                type="button"
                className="botao botao--primario botao--grande"
                disabled={processando}
                onClick={() =>
                  executar(() => gerarPix(pedido.id, usuarioId), "Gerando o código Pix...")
                }
              >
                Gerar código Pix de {formatarPreco(pedido.total)}
              </button>
            </>
          )}
        </section>
      )}

      {metodo === "boleto" && (
        <section className="bloco pagamento__painel" aria-labelledby="titulo-boleto">
          <h2 id="titulo-boleto" className="pagamento__titulo">
            <Icone nome="arquivo" tamanho={22} /> Boleto bancário
            {boleto && (
              <span className="selo selo--pendente">Vence {formatarDia(boleto.vencimento)}</span>
            )}
          </h2>
          {boleto ? (
            <>
              <dl className="boleto__dados">
                <div>
                  <dt>Beneficiário</dt>
                  <dd>BRPeças (simulação)</dd>
                </div>
                <div>
                  <dt>Valor</dt>
                  <dd>{formatarPreco(pedido.total)}</dd>
                </div>
              </dl>
              <CodigoBarrasIlustrativo linha={boleto.linha_digitavel} />
              <label htmlFor="boleto-linha">Linha digitável</label>
              <input
                id="boleto-linha"
                className="pagamento__codigo"
                readOnly
                value={boleto.linha_digitavel}
              />
              <p className="campo__dica">
                Pague até {formatarDia(boleto.vencimento)} em qualquer banco ou lotérica. A
                confirmação leva até 3 dias úteis; as peças são separadas depois disso.
              </p>
              <div className="pagamento__botoes">
                <button
                  type="button"
                  className="botao botao--primario"
                  onClick={() =>
                    copiar(boleto.linha_digitavel.replace(/\D/g, ""), "Linha digitável")
                  }
                >
                  <Icone nome="copiar" tamanho={18} /> Copiar linha digitável
                </button>
                {/* Não há PDF de verdade na simulação: a impressão do navegador faz esse papel */}
                <button type="button" className="botao botao--contorno" onClick={() => window.print()}>
                  <Icone nome="imprimir" tamanho={18} /> Imprimir boleto
                </button>
                <button
                  type="button"
                  className="botao botao--secundario"
                  disabled={processando}
                  onClick={() => simularPago("Confirmando o boleto...")}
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
                className="botao botao--primario botao--grande"
                disabled={processando}
                onClick={() =>
                  executar(() => gerarBoleto(pedido.id, usuarioId), "Gerando o boleto...")
                }
              >
                Gerar boleto de {formatarPreco(pedido.total)}
              </button>
            </>
          )}
        </section>
      )}

      {metodo === "carteira" && (
        <section className="bloco pagamento__painel" aria-labelledby="titulo-carteira">
          <h2 id="titulo-carteira" className="pagamento__titulo">
            <Icone nome="carteira" tamanho={22} /> Carteira digital
          </h2>
          <fieldset className="cartoes-escolha" disabled={processando}>
            <legend className="sr-only">Carteira</legend>
            {CARTEIRAS.map((nome) => (
              <label key={nome} className="opcao-cartao opcao-cartao--linha">
                <input
                  type="radio"
                  name="carteira"
                  className="sr-only"
                  checked={carteira === nome}
                  onChange={() => setCarteira(nome)}
                />
                <span className="opcao-cartao__texto">
                  <strong>{nome}</strong>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="campo__dica">
            Simulação: numa loja real, abriria a janela da carteira para você confirmar.
          </p>
          <button
            type="button"
            className="botao botao--primario botao--grande botao--largo"
            disabled={processando}
            onClick={() =>
              executar(
                () => pagarComCarteira(pedido.id, usuarioId, carteira),
                `Aguardando a confirmação no ${carteira}...`
              )
            }
          >
            Pagar {formatarPreco(pedido.total)} com {carteira}
          </button>
        </section>
      )}

      <p className="caixa-centro__status" role="status">
        {copiado}
      </p>
    </div>
  );
};

export default PagamentoPedido;
