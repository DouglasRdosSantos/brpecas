import { useEffect, useState } from "react";
import { Link, useOutletContext, useParams } from "react-router";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NaoEncontrada from "../componentes/NaoEncontrada";
import DevolucaoPedido from "../componentes/DevolucaoPedido";
import FotoPeca from "../componentes/FotoPeca";
import Icone from "../componentes/Icone";
import { listarPecas } from "../database/db";
import { buscarPedido } from "../database/pedidos";
import { STATUS, cancelarPedido } from "../database/pagamentos";
import { useSessao } from "../context/useSessao";
import { formatarEndereco } from "../utils/formatarEndereco";
import { textoPrazo } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { descreverPagamento, tipoDoStatus } from "../utils/formatarPedido";
import { formatarDataCurta, formatarDataHora } from "../utils/formatarData";

// As 5 etapas da linha do tempo do pedido (protótipo, Tela 8), com a data de cada uma.
// A data de "Em separação" vem do histórico que o administrador gera (RF13).
const linhaDoTempo = (pedido) => {
  const separacao = (pedido.historico ?? []).find((registro) =>
    registro.descricao.includes(STATUS.separacao)
  );
  return [
    { nome: "Pedido feito", data: pedido.criado_em },
    { nome: "Pagamento aprovado", data: pedido.pagamento?.pago_em },
    { nome: STATUS.separacao, data: separacao?.em },
    { nome: STATUS.enviado, data: pedido.enviado_em },
    { nome: STATUS.entregue, data: pedido.entregue_em },
  ];
};

// Em que etapa o pedido está (0 a 4), para pintar as etapas já feitas
const ORDEM_STATUS = [STATUS.pendente, STATUS.pago, STATUS.separacao, STATUS.enviado, STATUS.entregue];

// Mensagem do topo, conforme a situação do pedido
const mensagemTopo = (pedido) => {
  if (pedido.status === STATUS.pago) return { texto: "Pagamento aprovado!", tipo: "sucesso" };
  // Situações que o administrador muda (RF13)
  if (pedido.status === STATUS.separacao) {
    return { texto: "Estamos separando as suas peças.", tipo: "sucesso" };
  }
  if (pedido.status === STATUS.enviado) return { texto: "Seu pedido está a caminho!", tipo: "sucesso" };
  if (pedido.status === STATUS.entregue) return { texto: "Pedido entregue.", tipo: "sucesso" };
  if (pedido.status === STATUS.cancelado) return { texto: "Pedido cancelado.", tipo: "cancelado" };
  if (pedido.pagamento?.metodo === "boleto") return { texto: "Aguardando o pagamento do boleto.", tipo: "pendente" };
  return { texto: "Pedido registrado! Falta só o pagamento.", tipo: "pendente" };
};

// Detalhe de um pedido (RF11), ao lado da lista de "Meus pedidos" (Tela 8 do protótipo).
// O pagamento fica numa tela própria (/pedidos/:id/pagamento).
// A rota usa o RotaCliente; o buscarPedido só devolve pedidos do próprio cliente.
const PedidoPage = () => {
  const { id } = useParams();
  const { usuario } = useSessao();
  // A lista ao lado (MeusPedidos) passa uma função para se atualizar depois de um cancelamento
  const contexto = useOutletContext();
  const [fotos, setFotos] = useState({}); // { idDaPeca: endereço da foto }
  const [copiado, setCopiado] = useState("");
  const [pedido, setPedido] = useState(undefined); // undefined = carregando
  const [erro, setErro] = useState("");
  const [erroCancelar, setErroCancelar] = useState("");
  const [cancelando, setCancelando] = useState(false);

  useEffect(() => {
    let ignorar = false;
    buscarPedido(id, usuario.id)
      .then((encontrado) => {
        if (!ignorar) setPedido(encontrado ?? null);
      })
      .catch((erro) => {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar o pedido.");
      });
    return () => {
      ignorar = true;
    };
  }, [id, usuario.id]);

  // Fotos dos itens: o pedido guarda só nome, código e preço; a foto vem do catálogo
  useEffect(() => {
    let ignorar = false;
    listarPecas()
      .then((pecas) => {
        if (!ignorar) setFotos(Object.fromEntries(pecas.map((peca) => [peca.id, peca.foto])));
      })
      .catch((falha) => console.error(falha)); // sem as fotos, aparece a imagem "sem foto"
    return () => {
      ignorar = true;
    };
  }, []);

  // Busca de novo depois de cancelar ou pedir devolução
  const recarregar = async () => {
    const atualizado = await buscarPedido(id, usuario.id);
    setPedido(atualizado ?? null);
    await contexto?.recarregarLista?.();
  };

  const copiarRastreio = async () => {
    try {
      await navigator.clipboard.writeText(pedido.rastreio);
      setCopiado("Código de rastreio copiado.");
    } catch {
      setCopiado("Não foi possível copiar. Selecione o código e copie à mão.");
    }
  };

  const cancelar = async () => {
    if (cancelando) return;
    if (!window.confirm(`Cancelar o pedido ${pedido.numero}? As peças voltam para o estoque.`)) return;

    setCancelando(true);
    setErroCancelar("");
    try {
      const resultado = await cancelarPedido(pedido.id, usuario.id);
      if (!resultado.ok) setErroCancelar(resultado.erro);
      await recarregar();
    } catch (falha) {
      console.error(falha);
      setErroCancelar("Não foi possível cancelar o pedido. Tente de novo.");
    } finally {
      setCancelando(false);
    }
  };

  if (erro) return <MensagemErro mensagem={erro} />;
  if (pedido === undefined) return <Carregando />;
  if (pedido === null) return <NaoEncontrada />;

  const pendente = pedido.status === STATUS.pendente;
  const topo = mensagemTopo(pedido);

  const etapaAtual = ORDEM_STATUS.indexOf(pedido.status); // -1 quando cancelado
  const conferencia = pedido.conferencia_chassi;

  return (
    <article className="pedido" aria-labelledby="titulo-pedido">
      <header className="bloco pedido__topo">
        <div className="pedido__cabeca">
          <div>
            <p className="pedido__data">Pedido feito em {formatarDataHora(pedido.criado_em)}</p>
            <h1 id="titulo-pedido">Pedido {pedido.numero}</h1>
          </div>
          <span className={`selo selo--status selo--${tipoDoStatus(pedido.status)}`}>
            {pedido.status}
          </span>
        </div>
        {/* role="status": o leitor de tela anuncia quando a situação muda */}
        <p className={`pedido__mensagem pedido__mensagem--${topo.tipo}`} role="status">
          {topo.texto}
        </p>

        {/* Linha do tempo: as etapas feitas ficam verdes, com a data */}
        {etapaAtual >= 0 && (
          <ol className="linha-tempo">
            {linhaDoTempo(pedido).map((etapa, indice) => {
              const feita = indice <= etapaAtual;
              return (
                <li
                  key={etapa.nome}
                  className={`linha-tempo__item${feita ? " linha-tempo__item--feita" : ""}`}
                  aria-current={indice === etapaAtual ? "step" : undefined}
                >
                  <span className="linha-tempo__bola" aria-hidden="true">
                    {feita && <Icone nome="check" tamanho={16} />}
                  </span>
                  <span className="linha-tempo__nome">
                    {etapa.nome}
                    {!feita && <span className="sr-only"> (ainda não)</span>}
                  </span>
                  {etapa.data && feita && (
                    <span className="linha-tempo__data">{formatarDataCurta(etapa.data)}</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}

        {pendente && (
          <div className="pedido__pagar">
            <p>
              As peças ficam reservadas para você. Assim que o pagamento for aprovado, mandamos um
              e-mail para {usuario.email}.
            </p>
            <Link to={`/pedidos/${pedido.id}/pagamento`} className="botao botao--primario">
              Pagar {formatarPreco(pedido.total)}
            </Link>
          </div>
        )}
      </header>

      {pedido.status === STATUS.cancelado && (
        <p className="aviso aviso--erro">
          <Icone nome="alerta" tamanho={20} />
          <span>
            Este pedido foi cancelado
            {pedido.cancelado_por === "loja" ? " pela loja" : ""} em{" "}
            {formatarDataHora(pedido.cancelado_em)}.
            {pedido.motivo_cancelamento && ` Motivo: ${pedido.motivo_cancelamento}`}{" "}
            {/* estorno: o pedido já estava pago quando a loja cancelou */}
            {pedido.estorno
              ? `O valor de ${formatarPreco(pedido.total)} será devolvido pela mesma forma de pagamento.`
              : "Nada foi cobrado."}{" "}
            As peças voltaram para o estoque.
          </span>
        </p>
      )}

      <section className="bloco pedido__dados-cartao" aria-label="Entrega, pagamento e valores">
        {/* RF13: depois de enviado, o cliente vê o código de rastreio */}
        {pedido.rastreio && (
          <div className="rastreio">
            <span className="icone-redondo icone-redondo--azul">
              <Icone nome="caminhao" tamanho={22} />
            </span>
            <div>
              <p className="rastreio__rotulo">Código de rastreio · Correios</p>
              <p className="rastreio__codigo">{pedido.rastreio}</p>
            </div>
            <button type="button" className="botao botao--contorno" onClick={copiarRastreio}>
              <Icone nome="copiar" tamanho={18} /> Copiar
            </button>
            <p className="sr-only" role="status">
              {copiado}
            </p>
          </div>
        )}

        <div className="pedido__info">
          <div>
            <h2 className="pedido__subtitulo">Entrega</h2>
            <p>{formatarEndereco(pedido.endereco)}</p>
            <p className="campo__dica">
              {pedido.frete.nome}: chega em até {textoPrazo(pedido.frete.prazo_dias)} após o
              pagamento.
            </p>
          </div>
          <div>
            <h2 className="pedido__subtitulo">Pagamento</h2>
            {/* pago_em existe: o pagamento foi aprovado (mesmo que o pedido já tenha andado) */}
            {pedido.pagamento?.pago_em ? (
              <>
                <p>{descreverPagamento(pedido.pagamento)}</p>
                <p className="campo__dica">
                  Aprovado em {formatarDataHora(pedido.pagamento.pago_em)}
                  {pedido.pagamento.autorizacao && ` · autorização ${pedido.pagamento.autorizacao}`}
                </p>
              </>
            ) : (
              <p className="campo__dica">Ainda não pago.</p>
            )}
          </div>
          <div>
            <h2 className="pedido__subtitulo">Valores</h2>
            <dl className="resumo__linhas">
              <div>
                <dt>Subtotal</dt>
                <dd>{formatarPreco(pedido.subtotal)}</dd>
              </div>
              {/* RF09: desconto do cupom ou vale-presente usado no pedido */}
              {pedido.desconto > 0 && (
                <div>
                  <dt>Cupom {pedido.cupom.codigo}</dt>
                  <dd className="resumo__desconto">− {formatarPreco(pedido.desconto)}</dd>
                </div>
              )}
              <div>
                <dt>Frete</dt>
                <dd>{formatarPreco(pedido.frete.valor)}</dd>
              </div>
              <div className="resumo__total">
                <dt>Total</dt>
                <dd>{formatarPreco(pedido.total)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* RN-04: chassi informado e o resultado da conferência feita pelo administrador */}
      {pedido.chassi ? (
        <section
          className={`bloco pedido__chassi${conferencia?.confirmada === false ? " pedido__chassi--falhou" : ""}`}
          aria-labelledby="titulo-chassi-pedido"
        >
          <span
            className={`icone-redondo ${conferencia?.confirmada === false ? "icone-redondo--alerta" : "icone-redondo--verde"}`}
          >
            <Icone nome={conferencia?.confirmada === false ? "alerta" : "escudo"} tamanho={22} />
          </span>
          <div>
            <h2 id="titulo-chassi-pedido" className="pedido__subtitulo">
              {conferencia?.confirmada === true && "Compatibilidade confirmada"}
              {conferencia?.confirmada === false && "Compatibilidade NÃO confirmada"}
              {!conferencia && "Chassi aguardando conferência"}
            </h2>
            <p>
              Chassi <strong>{pedido.chassi}</strong>.{" "}
              {conferencia?.confirmada === true &&
                "Se precisar devolver por incompatibilidade, o frete de devolução é por nossa conta."}
              {conferencia?.confirmada === false &&
                `${conferencia.observacao ?? ""} Fale com o nosso atendimento.`}
              {!conferencia && "Nossa equipe vai conferir a compatibilidade antes do envio."}
            </p>
          </div>
        </section>
      ) : (
        <p className="aviso aviso--neutro">
          <Icone nome="alerta" tamanho={20} />
          <span>
            Chassi não informado: o frete de devolução por erro de aplicação fica com o comprador.
          </span>
        </p>
      )}

      <section className="bloco" aria-labelledby="titulo-itens">
        <h2 id="titulo-itens" className="pedido__subtitulo">
          Itens
        </h2>
        <ul className="pedido__itens">
          {pedido.itens.map((item) => (
            <li key={item.peca_id} className="pedido__item">
              <FotoPeca className="pedido__foto" src={fotos[item.peca_id]} alt="" />
              <div>
                <p className="pedido__item-nome">{item.nome}</p>
                <p className="campo__dica">
                  Cód. {item.codigo} · {item.quantidade} × {formatarPreco(item.preco)}
                </p>
              </div>
              <strong>{formatarPreco(item.subtotal)}</strong>
            </li>
          ))}
        </ul>
      </section>

      {/* RF15: depois de entregue, o cliente pode pedir devolução ou garantia */}
      {pedido.status === STATUS.entregue && (
        <DevolucaoPedido pedido={pedido} usuarioId={usuario.id} onAtualizado={recarregar} />
      )}

      {erroCancelar && <MensagemErro mensagem={erroCancelar} />}

      <div className="caixa-centro__botoes">
        <Link to="/catalogo" className="botao botao--secundario">
          Continuar comprando
        </Link>
        {pendente && (
          <button
            type="button"
            className="botao botao--perigo"
            onClick={cancelar}
            disabled={cancelando}
          >
            {cancelando ? "Cancelando..." : "Cancelar pedido"}
          </button>
        )}
      </div>
    </article>
  );
};

export default PedidoPage;
