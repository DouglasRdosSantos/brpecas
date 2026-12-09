import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NaoEncontrada from "../componentes/NaoEncontrada";
import {
  PROXIMO_STATUS,
  avancarStatus,
  buscarPedidoAdmin,
  cancelarPedidoAdmin,
  corrigirRastreio,
  faltaConferirChassi,
  podeCancelar,
  podeConferirChassi,
  registrarConferenciaChassi,
} from "../database/gestaoPedidos";
import { STATUS } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarEndereco } from "../utils/formatarEndereco";
import { formatarPreco } from "../utils/formatarPreco";
import { descreverPagamento, tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataHora } from "../utils/formatarData";
import { textoPrazo } from "../utils/frete";
import AnaliseSolicitacao from "../componentes/AnaliseSolicitacao";

// RF13: um pedido visto pelo administrador, com as ações da loja:
// avançar a situação, informar/corrigir o rastreio, conferir o chassi (RN-04) e cancelar.
const AdminPedido = () => {
  const { id } = useParams();
  const { usuario } = useSessao();
  const [pedido, setPedido] = useState(undefined); // undefined = carregando; null = não existe
  const [erroCarregar, setErroCarregar] = useState("");

  // Resultado da última ação
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false); // trava os botões enquanto grava

  // Campos dos formulários
  const [rastreio, setRastreio] = useState("");
  const [motivo, setMotivo] = useState("");
  const [compativel, setCompativel] = useState(""); // "sim" | "nao"
  const [observacao, setObservacao] = useState("");

  // Mesmo padrão da PedidoPage: "ignorar" evita mostrar a resposta de um pedido
  // antigo se o id da URL mudar antes da busca terminar
  useEffect(() => {
    let ignorar = false;
    buscarPedidoAdmin(id, usuario.id)
      .then((encontrado) => {
        if (!ignorar) setPedido(encontrado ?? null);
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setErroCarregar("Não foi possível carregar o pedido.");
      });
    return () => {
      ignorar = true;
    };
  }, [id, usuario.id]);

  // RF15: o link da lista de devoluções termina em "#devolucoes". Como o pedido
  // chega depois (busca no banco), o navegador não acha a seção sozinho: rolamos até ela.
  const { hash } = useLocation();
  const carregou = Boolean(pedido);
  useEffect(() => {
    if (carregou && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [carregou, hash]);

  // Busca de novo depois de cada ação
  const recarregar = async () => {
    const encontrado = await buscarPedidoAdmin(id, usuario.id);
    setPedido(encontrado ?? null);
  };

  // Roda uma ação do banco e mostra o resultado. Todas as ações seguem o mesmo
  // caminho: travar os botões, gravar, mostrar a mensagem e buscar o pedido de novo.
  const executar = async (acao, textoSucesso, limparCampos) => {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      const resultado = await acao();
      if (resultado.ok) {
        setAviso(textoSucesso);
        limparCampos?.(); // ?.() = só chama se a função foi passada
      } else {
        setErro(resultado.erro);
      }
      // Busca de novo mesmo com erro: o cliente pode ter mudado o pedido nesse meio-tempo
      await recarregar();
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  if (erroCarregar) return <MensagemErro mensagem={erroCarregar} />;
  if (pedido === undefined) return <Carregando />;
  if (pedido === null) return <NaoEncontrada />;

  const proximo = PROXIMO_STATUS[pedido.status];
  const vaiEnviar = proximo === STATUS.enviado;
  const bloqueadoPeloChassi = vaiEnviar && faltaConferirChassi(pedido);

  const avancar = (evento) => {
    evento.preventDefault();
    executar(
      () => avancarStatus(usuario.id, pedido.id, rastreio),
      `Pedido marcado como "${proximo}". O cliente foi avisado por e-mail.`,
      () => setRastreio("")
    );
  };

  const corrigir = (evento) => {
    evento.preventDefault();
    executar(
      () => corrigirRastreio(usuario.id, pedido.id, rastreio),
      "Código de rastreio corrigido. O cliente foi avisado por e-mail.",
      () => setRastreio("")
    );
  };

  const conferir = (evento) => {
    evento.preventDefault();
    if (compativel === "") {
      setErro("Escolha se a compatibilidade foi confirmada ou não.");
      return;
    }
    executar(
      () => registrarConferenciaChassi(usuario.id, pedido.id, compativel === "sim", observacao),
      "Conferência do chassi registrada.",
      () => {
        setCompativel("");
        setObservacao("");
      }
    );
  };

  const cancelar = (evento) => {
    evento.preventDefault();
    if (!window.confirm(`Cancelar o pedido ${pedido.numero}? As peças voltam para o estoque.`)) return;
    executar(
      () => cancelarPedidoAdmin(usuario.id, pedido.id, motivo),
      "Pedido cancelado. O cliente foi avisado por e-mail.",
      () => setMotivo("")
    );
  };

  return (
    <article className="pedido">
      <header className="pedido__topo">
        <p>
          <Link to="/admin/pedidos">← Todos os pedidos</Link>
        </p>
        <h1>Pedido {pedido.numero}</h1>
        <p>Feito em {formatarDataHora(pedido.criado_em)}</p>
        <p>
          Situação:{" "}
          <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
            {pedido.status}
          </span>
        </p>
        {pedido.cliente && (
          <p>
            Cliente: <strong>{pedido.cliente.nome}</strong> · {pedido.cliente.email}
            {pedido.cliente.celular && ` · celular ${pedido.cliente.celular}`}
          </p>
        )}
      </header>

      {erro && <MensagemErro mensagem={erro} />}
      {/* Fica sempre na tela (mesmo vazio) para o leitor de tela anunciar o aviso */}
      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      {/* ---------- Ações da loja ---------- */}
      <section className="checkout__secao" aria-labelledby="titulo-acoes">
        <h2 id="titulo-acoes">Situação do pedido</h2>

        {pedido.status === STATUS.pendente && (
          <p>
            Aguardando o pagamento do cliente. A loja não marca o pedido como pago: isso acontece
            sozinho quando o pagamento é aprovado (RF08).
          </p>
        )}

        {proximo && (
          <form className="admin-pedido__form" onSubmit={avancar}>
            {vaiEnviar && (
              <div className="campo">
                <label htmlFor="rastreio">Código de rastreio *</label>
                <input
                  id="rastreio"
                  value={rastreio}
                  onChange={(evento) => setRastreio(evento.target.value)}
                  placeholder="Ex.: AB123456789BR"
                  autoComplete="off"
                  aria-describedby="rastreio-dica"
                />
                <p id="rastreio-dica" className="campo__dica">
                  O cliente recebe o código por e-mail.
                </p>
              </div>
            )}
            {bloqueadoPeloChassi && (
              <p className="resumo__alerta">
                O cliente informou o chassi: registre a conferência abaixo antes de enviar (RN-04).
              </p>
            )}
            <button
              type="submit"
              className="botao botao--primario"
              disabled={ocupado || bloqueadoPeloChassi}
            >
              Marcar como &quot;{proximo}&quot;
            </button>
          </form>
        )}

        {pedido.status === STATUS.enviado && (
          <form className="admin-pedido__form" onSubmit={corrigir}>
            <p>
              Código de rastreio: <strong className="pedido__rastreio">{pedido.rastreio}</strong>
            </p>
            <div className="campo">
              <label htmlFor="rastreio-novo">Corrigir o código de rastreio</label>
              <input
                id="rastreio-novo"
                value={rastreio}
                onChange={(evento) => setRastreio(evento.target.value)}
                placeholder="Novo código"
                autoComplete="off"
              />
            </div>
            <button type="submit" className="botao botao--secundario" disabled={ocupado}>
              Salvar novo código
            </button>
          </form>
        )}

        {pedido.status === STATUS.entregue && (
          <p>
            Pedido entregue. Código de rastreio: <strong>{pedido.rastreio}</strong>.
          </p>
        )}

        {pedido.status === STATUS.cancelado && (
          <p className="resumo__alerta">
            Cancelado {pedido.cancelado_por === "loja" ? "pela loja" : "pelo cliente"} em{" "}
            {formatarDataHora(pedido.cancelado_em)}.
            {pedido.motivo_cancelamento && ` Motivo: ${pedido.motivo_cancelamento}`}
            {pedido.estorno && ` Estorno de ${formatarPreco(pedido.total)} para o cliente.`}
          </p>
        )}
      </section>

      {/* ---------- RN-04: conferência do chassi ---------- */}
      {pedido.chassi && (
        <section className="checkout__secao" aria-labelledby="titulo-chassi">
          <h2 id="titulo-chassi">Conferência do chassi (RN-04)</h2>
          <p>
            Chassi informado pelo cliente: <strong className="pedido__rastreio">{pedido.chassi}</strong>
          </p>

          {pedido.conferencia_chassi ? (
            <p className={pedido.conferencia_chassi.confirmada ? undefined : "resumo__alerta"}>
              {pedido.conferencia_chassi.confirmada
                ? "Compatibilidade CONFIRMADA: se houver devolução por incompatibilidade, a loja paga o frete."
                : "Compatibilidade NÃO confirmada."}{" "}
              {pedido.conferencia_chassi.observacao &&
                `Observação: ${pedido.conferencia_chassi.observacao}`}{" "}
              (registrado em {formatarDataHora(pedido.conferencia_chassi.em)})
            </p>
          ) : (
            <p>Ainda não conferido.</p>
          )}

          {podeConferirChassi(pedido) && (
            <form className="admin-pedido__form" onSubmit={conferir}>
              <fieldset>
                <legend>
                  {pedido.conferencia_chassi ? "Corrigir a conferência" : "Resultado da conferência"}
                </legend>
                <label className="campo campo--checkbox">
                  <input
                    type="radio"
                    name="compativel"
                    value="sim"
                    checked={compativel === "sim"}
                    onChange={(evento) => setCompativel(evento.target.value)}
                  />
                  As peças servem neste chassi
                </label>
                <label className="campo campo--checkbox">
                  <input
                    type="radio"
                    name="compativel"
                    value="nao"
                    checked={compativel === "nao"}
                    onChange={(evento) => setCompativel(evento.target.value)}
                  />
                  Não foi possível confirmar
                </label>
              </fieldset>
              <div className="campo">
                <label htmlFor="observacao">
                  Observação {compativel === "nao" ? "*" : "(opcional)"}
                </label>
                <textarea
                  id="observacao"
                  rows={2}
                  value={observacao}
                  onChange={(evento) => setObservacao(evento.target.value)}
                  placeholder="Ex.: o chassi é de um Gol 2012; o amortecedor serve de 2013 a 2018."
                />
              </div>
              <button type="submit" className="botao botao--primario" disabled={ocupado}>
                Registrar conferência
              </button>
            </form>
          )}
        </section>
      )}

      {/* ---------- Itens ---------- */}
      <section aria-labelledby="titulo-itens">
        <h2 id="titulo-itens">Itens</h2>
        <div className="tabela-wrapper">
          <table className="tabela">
            <thead>
              <tr>
                <th scope="col">Peça</th>
                <th scope="col">Quantidade</th>
                <th scope="col">Preço unitário</th>
                <th scope="col">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {pedido.itens.map((item) => (
                <tr key={item.peca_id}>
                  <td>
                    {/* Link para a peça: ali está a tabela de veículos compatíveis */}
                    <Link to={`/pecas/${item.peca_id}`}>{item.nome}</Link>{" "}
                    <span className="pedido__codigo">({item.codigo})</span>
                  </td>
                  <td>{item.quantidade}</td>
                  <td>{formatarPreco(item.preco)}</td>
                  <td>{formatarPreco(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="pedido__colunas">
        <section aria-labelledby="titulo-entrega">
          <h2 id="titulo-entrega">Entrega e pagamento</h2>
          <p>{formatarEndereco(pedido.endereco)}</p>
          <p>
            {pedido.frete.nome}: até {textoPrazo(pedido.frete.prazo_dias)} após o pagamento.
          </p>
          <p>
            Pagamento:{" "}
            {pedido.pagamento?.pago_em
              ? `${descreverPagamento(pedido.pagamento)}, aprovado em ${formatarDataHora(pedido.pagamento.pago_em)}`
              : "ainda não aprovado"}
          </p>
        </section>

        <section className="resumo" aria-labelledby="titulo-valores">
          <h2 id="titulo-valores">Valores</h2>
          <dl className="resumo__valores">
            <dt>Subtotal</dt>
            <dd>{formatarPreco(pedido.subtotal)}</dd>
            {/* RF09: desconto do cupom ou vale-presente usado no pedido */}
            {pedido.desconto > 0 && (
              <>
                <dt>Desconto ({pedido.cupom.codigo})</dt>
                <dd className="resumo__desconto">− {formatarPreco(pedido.desconto)}</dd>
              </>
            )}
            <dt>Frete</dt>
            <dd>{formatarPreco(pedido.frete.valor)}</dd>
            <dt className="resumo__total">Total</dt>
            <dd className="resumo__total">{formatarPreco(pedido.total)}</dd>
          </dl>
        </section>
      </div>

      {/* ---------- RF15: devolução e garantia ---------- */}
      {pedido.solicitacoes?.length > 0 && (
        // id="devolucoes": a lista de devoluções abre a página direto nesta parte
        <section className="checkout__secao" id="devolucoes" aria-labelledby="titulo-devolucoes">
          <h2 id="titulo-devolucoes">Devolução e garantia</h2>
          {pedido.solicitacoes.map((solicitacao) => (
            <AnaliseSolicitacao
              key={solicitacao.id}
              pedido={pedido}
              solicitacao={solicitacao}
              adminId={usuario.id}
              onAtualizado={recarregar}
            />
          ))}
        </section>
      )}

      {/* ---------- Histórico ---------- */}
      {pedido.historico?.length > 0 && (
        <section aria-labelledby="titulo-historico">
          <h2 id="titulo-historico">Histórico da loja</h2>
          <ol className="admin-pedido__historico">
            {pedido.historico.map((registro, indice) => (
              <li key={`${registro.em}-${indice}`}>
                {formatarDataHora(registro.em)}: {registro.descricao}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ---------- Cancelar ---------- */}
      {podeCancelar(pedido) && (
        <section className="checkout__secao" aria-labelledby="titulo-cancelar">
          <h2 id="titulo-cancelar">Cancelar pedido</h2>
          <form className="admin-pedido__form" onSubmit={cancelar}>
            <div className="campo">
              <label htmlFor="motivo">Motivo do cancelamento *</label>
              <textarea
                id="motivo"
                rows={2}
                value={motivo}
                onChange={(evento) => setMotivo(evento.target.value)}
                aria-describedby="motivo-dica"
              />
              <p id="motivo-dica" className="campo__dica">
                O motivo vai no e-mail para o cliente. As peças voltam para o estoque
                {pedido.status !== STATUS.pendente &&
                  `, e o valor de ${formatarPreco(pedido.total)} é estornado`}
                .
              </p>
            </div>
            <button type="submit" className="botao botao--perigo" disabled={ocupado}>
              Cancelar pedido
            </button>
          </form>
        </section>
      )}
    </article>
  );
};

export default AdminPedido;
