import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import FormEndereco from "../components/FormEndereco";
import { listarPecas } from "../database/db";
import { adicionarEndereco, listarEnderecos } from "../database/usuarios";
import { criarPedido } from "../database/pedidos";
import { useCarrinho } from "../context/useCarrinho";
import { useSessao } from "../context/useSessao";
import { calcularFrete, textoPrazo } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { formatarEndereco } from "../utils/formatarEndereco";
import { limparChassi, validarChassi } from "../utils/validacoes";
import { consultarCupom } from "../database/cupons";
import { CATEGORIAS_CUPOM, calcularDesconto, descreverDesconto } from "../utils/cupons";

// RF07: finalização da compra (só para cliente logado: a rota usa o RotaCliente)
const Checkout = () => {
  const { usuario } = useSessao();
  const { itens, carregado, limpar, sincronizar } = useCarrinho();
  const navigate = useNavigate();

  const [pecas, setPecas] = useState(null); // null = carregando
  const [enderecos, setEnderecos] = useState([]);
  const [enderecoId, setEnderecoId] = useState(null);
  const [novoEndereco, setNovoEndereco] = useState(false);
  const [modalidade, setModalidade] = useState("economico");
  const [chassi, setChassi] = useState("");
  const [erroChassi, setErroChassi] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  // RF09: cupom ou vale-presente
  const [codigoDigitado, setCodigoDigitado] = useState("");
  const [cupom, setCupom] = useState(null); // cupom aplicado: { codigo, categoria, tipo, valor }
  const [erroCupom, setErroCupom] = useState("");
  const [conferindoCupom, setConferindoCupom] = useState(false);

  useEffect(() => {
    let ignorar = false;

    const carregar = async () => {
      try {
        const [listaPecas, listaEnderecos] = await Promise.all([
          listarPecas(),
          listarEnderecos(usuario.id),
        ]);
        if (ignorar) return;
        setPecas(listaPecas);
        setEnderecos(listaEnderecos);
        // Já deixa marcado o último endereço usado; sem nenhum, abre o formulário
        setEnderecoId(listaEnderecos.at(-1)?.id ?? null);
        setNovoEndereco(listaEnderecos.length === 0);
      } catch (erro) {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar os dados da compra.");
      }
    };
    carregar();

    return () => {
      ignorar = true;
    };
  }, [usuario.id]);

  if (erro && pecas === null) return <MensagemErro mensagem={erro} />;
  if (pecas === null || !carregado) return <Carregando />;

  // Itens do carrinho com os dados atuais da peça
  const linhas = itens
    .map((item) => {
      const peca = pecas.find((p) => p.id === item.id);
      return peca ? { ...peca, quantidade: item.quantidade } : null;
    })
    .filter((linha) => linha !== null);

  if (linhas.length === 0) {
    return (
      <section className="caixa-centro">
        <h1>Finalizar compra</h1>
        <p>Seu carrinho está vazio.</p>
        <Link to="/" className="botao botao--primario">
          Ver o catálogo
        </Link>
      </section>
    );
  }

  const unidades = linhas.reduce((soma, linha) => soma + linha.quantidade, 0);
  const subtotal = linhas.reduce((soma, linha) => soma + linha.preco * linha.quantidade, 0);
  const endereco = enderecos.find((e) => e.id === enderecoId) ?? null;
  const opcoesFrete = endereco ? calcularFrete(endereco.cep, unidades) : [];
  const frete = opcoesFrete.find((opcao) => opcao.id === modalidade) ?? null;
  // O desconto é recalculado a cada renderização: se o subtotal mudar, ele acompanha
  const desconto = cupom ? calcularDesconto(cupom, subtotal) : 0;
  const total = subtotal - desconto + (frete?.valor ?? 0);
  const chassiValido = validarChassi(chassi);

  // RF09: confere o código no banco (validade, limite de uso, se está ativo)
  const aplicarCupom = async (evento) => {
    evento.preventDefault();
    setErroCupom("");
    if (codigoDigitado.trim() === "") {
      setErroCupom("Digite o código do cupom ou do vale-presente.");
      return;
    }

    setConferindoCupom(true);
    try {
      const resultado = await consultarCupom(codigoDigitado, subtotal);
      if (resultado.ok) {
        setCupom(resultado.cupom);
        setCodigoDigitado("");
      } else {
        setErroCupom(resultado.erro); // o motivo da recusa (vencido, esgotado...)
      }
    } catch (falha) {
      console.error(falha);
      setErroCupom("Não foi possível conferir o código. Tente de novo.");
    } finally {
      setConferindoCupom(false);
    }
  };

  const salvarEndereco = async (dados) => {
    try {
      const salvo = await adicionarEndereco(usuario.id, dados);
      setEnderecos([...enderecos, salvo]);
      setEnderecoId(salvo.id);
      setNovoEndereco(false);
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível salvar o endereço.");
    }
  };

  const conferirChassi = () => {
    setErroChassi(
      chassi.trim() === "" || chassiValido
        ? ""
        : "O chassi tem 17 letras e números (sem I, O e Q). Confira no documento do veículo."
    );
  };

  const confirmar = async () => {
    setErro("");
    if (chassi.trim() !== "" && !chassiValido) {
      conferirChassi();
      document.getElementById("chassi")?.focus();
      return;
    }

    setEnviando(true); // RNF08: trava o botão para não criar o pedido duas vezes
    try {
      const resultado = await criarPedido({
        usuarioId: usuario.id,
        itens,
        endereco,
        modalidadeFrete: modalidade,
        chassi,
        codigoCupom: cupom?.codigo ?? "",
      });
      if (resultado.ok) {
        limpar();
        navigate(`/pedidos/${resultado.id}`, { replace: true });
        return;
      }
      setErro(resultado.erro);
      // O cupom deixou de valer entre a tela e a confirmação (ex.: alguém usou a última vaga)
      if (resultado.cupomRecusado) {
        setCupom(null);
        setErroCupom(resultado.erro);
      }
      // O estoque pode ter mudado: atualiza o carrinho com os dados novos do banco
      const atualizadas = await listarPecas();
      setPecas(atualizadas);
      sincronizar(atualizadas);
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível registrar o pedido. Seu carrinho foi mantido; tente novamente.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <CabecalhoPagina titulo="Finalizar compra" subtitulo="Confira a entrega e confirme o pedido." />

      {erro && <MensagemErro mensagem={erro} />}

      <div className="checkout">
        <div className="checkout__etapas">
          {/* ---------- 1. Endereço ---------- */}
          <section className="checkout__secao" aria-labelledby="titulo-endereco">
            <h2 id="titulo-endereco">1. Endereço de entrega</h2>

            {enderecos.length > 0 && (
              <fieldset className="opcoes opcoes--lista">
                <legend className="sr-only">Escolha o endereço</legend>
                {enderecos.map((e) => (
                  <label key={e.id} className="opcao opcao--cartao">
                    <input
                      type="radio"
                      name="endereco"
                      checked={e.id === enderecoId && !novoEndereco}
                      onChange={() => {
                        setEnderecoId(e.id);
                        setNovoEndereco(false);
                      }}
                    />
                    {formatarEndereco(e)}
                  </label>
                ))}
              </fieldset>
            )}

            {novoEndereco ? (
              <FormEndereco
                onSalvar={salvarEndereco}
                onCancelar={enderecos.length > 0 ? () => setNovoEndereco(false) : null}
              />
            ) : (
              <button
                type="button"
                className="botao botao--secundario"
                onClick={() => setNovoEndereco(true)}
              >
                + Cadastrar outro endereço
              </button>
            )}
          </section>

          {/* ---------- 2. Frete ---------- */}
          <section className="checkout__secao" aria-labelledby="titulo-frete">
            <h2 id="titulo-frete">2. Forma de entrega</h2>
            {endereco && !novoEndereco ? (
              <fieldset className="opcoes opcoes--lista">
                <legend className="sr-only">Escolha a forma de entrega</legend>
                {opcoesFrete.map((opcao) => (
                  <label key={opcao.id} className="opcao opcao--cartao">
                    <input
                      type="radio"
                      name="frete"
                      value={opcao.id}
                      checked={modalidade === opcao.id}
                      onChange={() => setModalidade(opcao.id)}
                    />
                    <span>
                      <strong>{opcao.nome}</strong>: {formatarPreco(opcao.valor)} · chega em até{" "}
                      {textoPrazo(opcao.prazo_dias)}
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className="campo__dica">Escolha ou cadastre o endereço para calcular o frete.</p>
            )}
          </section>

          {/* ---------- 3. Chassi (RN-04) ---------- */}
          <section className="checkout__secao" aria-labelledby="titulo-chassi">
            <h2 id="titulo-chassi">3. Chassi do veículo (recomendado)</h2>
            <div className="campo">
              <label htmlFor="chassi">Número do chassi (VIN)</label>
              <input
                id="chassi"
                value={chassi}
                maxLength={20}
                autoCapitalize="characters"
                spellCheck="false"
                placeholder="17 letras e números"
                onChange={(evento) => setChassi(limparChassi(evento.target.value))}
                onBlur={conferirChassi}
                aria-invalid={erroChassi ? true : undefined}
                aria-describedby={`chassi-regra${erroChassi ? " chassi-erro" : ""}`}
              />
              {erroChassi && (
                <p id="chassi-erro" className="campo__erro">
                  {erroChassi}
                </p>
              )}
            </div>
            <p id="chassi-regra" className="aviso-simulacao">
              Com o chassi, nossa equipe confere se a peça serve no seu veículo antes do envio. Se a
              compatibilidade for confirmada e a peça não servir, <strong>a loja paga o frete da
              devolução</strong>. Sem o chassi (ou com um chassi inválido), o frete de devolução por
              erro de aplicação fica com o comprador.
            </p>
          </section>

          {/* ---------- 4. Cupom ou vale-presente (RF09) ---------- */}
          <section className="checkout__secao" aria-labelledby="titulo-cupom">
            <h2 id="titulo-cupom">4. Cupom ou vale-presente (opcional)</h2>

            {cupom ? (
              <div className="cupom-aplicado" role="status">
                <p>
                  <strong>{cupom.codigo}</strong> ({CATEGORIAS_CUPOM[cupom.categoria]}):{" "}
                  {descreverDesconto(cupom)} aplicado. Você economiza{" "}
                  <strong>{formatarPreco(desconto)}</strong>.
                </p>
                <button
                  type="button"
                  className="botao botao--secundario"
                  onClick={() => setCupom(null)}
                >
                  Remover cupom
                </button>
              </div>
            ) : (
              // Um <form> próprio: Enter no campo aplica o cupom (e não confirma o pedido)
              <form className="cupom-form" onSubmit={aplicarCupom}>
                <div className="campo">
                  <label htmlFor="cupom">Código</label>
                  <input
                    id="cupom"
                    value={codigoDigitado}
                    onChange={(evento) => setCodigoDigitado(evento.target.value.toUpperCase())}
                    placeholder="Ex.: BEMVINDO10"
                    autoComplete="off"
                    spellCheck="false"
                    aria-invalid={erroCupom ? true : undefined}
                    aria-describedby={erroCupom ? "cupom-erro cupom-dica" : "cupom-dica"}
                  />
                </div>
                <button
                  type="submit"
                  className="botao botao--primario"
                  disabled={conferindoCupom}
                >
                  {conferindoCupom ? "Conferindo..." : "Aplicar"}
                </button>
              </form>
            )}

            {/* role="alert": o motivo da recusa é lido na hora pelo leitor de tela */}
            {erroCupom && !cupom && (
              <p id="cupom-erro" className="campo__erro" role="alert">
                {erroCupom}
              </p>
            )}
            <p id="cupom-dica" className="campo__dica">
              O desconto vale sobre as peças; o frete é cobrado normalmente.
            </p>
          </section>
        </div>

        {/* ---------- Resumo ---------- */}
        <aside className="resumo" aria-labelledby="titulo-resumo-pedido">
          <h2 id="titulo-resumo-pedido">Resumo do pedido</h2>
          <ul className="resumo__itens">
            {linhas.map((linha) => (
              <li key={linha.id}>
                <span>
                  {linha.quantidade} × {linha.nome}
                </span>
                <span>{formatarPreco(linha.preco * linha.quantidade)}</span>
              </li>
            ))}
          </ul>
          <dl className="resumo__valores">
            <dt>Subtotal</dt>
            <dd>{formatarPreco(subtotal)}</dd>
            {cupom && (
              <>
                <dt>Desconto ({cupom.codigo})</dt>
                <dd className="resumo__desconto">− {formatarPreco(desconto)}</dd>
              </>
            )}
            <dt>Frete</dt>
            <dd>{frete ? formatarPreco(frete.valor) : "a calcular"}</dd>
            <dt className="resumo__total">Total</dt>
            <dd className="resumo__total">{formatarPreco(total)}</dd>
          </dl>

          {!chassiValido && (
            <p className="resumo__alerta">Sem chassi: o frete de devolução por erro de aplicação é seu.</p>
          )}

          <button
            type="button"
            className="botao botao--destaque resumo__botao"
            onClick={confirmar}
            disabled={!frete || novoEndereco || enviando}
          >
            {enviando ? "Registrando pedido..." : "Confirmar pedido"}
          </button>
          <p className="campo__dica">
            Você escolhe a forma de pagamento (cartão, Pix, boleto ou carteira digital) na próxima tela.
          </p>
          <Link to="/carrinho" className="resumo__voltar">
            Voltar ao carrinho
          </Link>
        </aside>
      </div>
    </>
  );
};

export default Checkout;
