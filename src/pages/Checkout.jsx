import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import EtapasCompra from "../componentes/EtapasCompra";
import Icone from "../componentes/Icone";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import FormEndereco from "../componentes/FormEndereco";
import { listarPecas } from "../database/db";
import { adicionarEndereco, listarEnderecos } from "../database/usuarios";
import { criarPedido } from "../database/pedidos";
import { useCarrinho } from "../context/useCarrinho";
import { useSessao } from "../context/useSessao";
import { calcularFrete, textoPrazo } from "../utils/frete";
import { formatarPreco } from "../utils/formatarPreco";
import { formatarCEP, limparChassi, validarChassi } from "../utils/validacoes";
import { consultarCupom } from "../database/cupons";
import { CATEGORIAS_CUPOM, calcularDesconto, descreverDesconto } from "../utils/cupons";

// RF07: finalização da compra, etapa "Entrega" (Tela 5 do protótipo).
// Só para cliente logado: a rota usa o RotaCliente.
// Ao continuar, o pedido é criado como "Pendente de pagamento" e o cliente vai para a
// tela de pagamento (/pedidos/:id/pagamento).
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
      <section className="bloco caixa-centro">
        <h1>Finalizar compra</h1>
        <p>Seu carrinho está vazio.</p>
        <Link to="/catalogo" className="botao botao--primario">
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
        navigate(`/pedidos/${resultado.id}/pagamento`, { replace: true });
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
      <EtapasCompra atual={3} />

      {erro && <MensagemErro mensagem={erro} />}

      <div className="checkout">
        <div className="checkout__etapas">
          <h1 className="checkout__titulo">Entrega</h1>

          {/* ---------- Endereço ---------- */}
          <section className="bloco checkout__secao" aria-labelledby="titulo-endereco">
            <h2 id="titulo-endereco">Endereço de entrega</h2>

            <fieldset className="enderecos">
              <legend className="sr-only">Escolha o endereço</legend>
              {enderecos.map((e) => (
                <label key={e.id} className="opcao-cartao">
                  <input
                    type="radio"
                    name="endereco"
                    className="sr-only"
                    checked={e.id === enderecoId && !novoEndereco}
                    onChange={() => {
                      setEnderecoId(e.id);
                      setNovoEndereco(false);
                    }}
                  />
                  <span className="opcao-cartao__icone">
                    <Icone nome="pin" tamanho={20} />
                  </span>
                  <span className="opcao-cartao__texto">
                    <strong>
                      {e.logradouro}, {e.numero}
                      {e.complemento && ` - ${e.complemento}`}
                    </strong>
                    {e.bairro} · {e.cidade}/{e.uf} · CEP {formatarCEP(e.cep)}
                  </span>
                </label>
              ))}
              {!novoEndereco && (
                <button
                  type="button"
                  className="opcao-cartao opcao-cartao--novo"
                  onClick={() => setNovoEndereco(true)}
                >
                  <Icone nome="mais" tamanho={20} /> Novo endereço
                </button>
              )}
            </fieldset>

            {novoEndereco && (
              <FormEndereco
                onSalvar={salvarEndereco}
                onCancelar={enderecos.length > 0 ? () => setNovoEndereco(false) : null}
              />
            )}
          </section>

          {/* ---------- Frete ---------- */}
          <section className="bloco checkout__secao" aria-labelledby="titulo-frete">
            <h2 id="titulo-frete">
              {endereco && !novoEndereco ? `Frete para o CEP ${formatarCEP(endereco.cep)}` : "Frete"}
            </h2>
            {endereco && !novoEndereco ? (
              <fieldset className="fretes">
                <legend className="sr-only">Escolha a forma de entrega</legend>
                {opcoesFrete.map((opcao) => (
                  <label key={opcao.id} className="opcao-cartao opcao-cartao--linha">
                    <input
                      type="radio"
                      name="frete"
                      className="sr-only"
                      value={opcao.id}
                      checked={modalidade === opcao.id}
                      onChange={() => setModalidade(opcao.id)}
                    />
                    <span className="opcao-cartao__icone">
                      <Icone nome={opcao.id === "expresso" ? "raio" : "caminhao"} tamanho={20} />
                    </span>
                    <span className="opcao-cartao__texto">
                      <strong>{opcao.nome}</strong>
                      Prazo: até {textoPrazo(opcao.prazo_dias)}
                    </span>
                    <span className="opcao-cartao__valor">{formatarPreco(opcao.valor)}</span>
                  </label>
                ))}
              </fieldset>
            ) : (
              <p className="campo__dica">Escolha ou cadastre o endereço para calcular o frete.</p>
            )}
          </section>

          {/* ---------- Chassi (RN-04): o diferencial da loja ---------- */}
          <section
            className="bloco checkout__secao checkout__chassi"
            aria-labelledby="titulo-chassi"
          >
            <div className="checkout__chassi-topo">
              <span className="icone-redondo icone-redondo--verde">
                <Icone nome="escudo" tamanho={22} />
              </span>
              <div>
                <h2 id="titulo-chassi">Chassi do veículo (VIN)</h2>
                <p className="campo__dica">Opcional, mas recomendado</p>
              </div>
              <span className="selo selo--compativel">Diferencial BRPeças</span>
            </div>

            <div className="campo">
              <label htmlFor="chassi">Número do chassi</label>
              <div className="campo__caixa campo__caixa--check">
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
                  aria-describedby={`chassi-situacao${erroChassi ? " chassi-erro" : ""}`}
                />
                {chassiValido && <Icone nome="check" tamanho={20} className="campo__ok" />}
              </div>
              <p id="chassi-situacao" className={chassiValido ? "campo__sucesso" : "campo__dica"}>
                {chassi.length} de 17 caracteres{chassiValido && " · formato válido"}
              </p>
              {erroChassi && (
                <p id="chassi-erro" className="campo__erro">
                  {erroChassi}
                </p>
              )}
            </div>

            <div className="checkout__chassi-regras">
              <p className="aviso aviso--sucesso">
                <Icone nome="check" tamanho={20} />
                <span>
                  <strong>Com chassi confirmado:</strong> nossa equipe confere a peça antes do envio
                  e, se a compatibilidade confirmada falhar, a loja paga o frete da devolução.
                </span>
              </p>
              <p className="aviso aviso--neutro">
                <Icone nome="alerta" tamanho={20} />
                <span>
                  <strong>Sem chassi ou chassi inválido:</strong> o frete de devolução por erro de
                  aplicação fica com o comprador.
                </span>
              </p>
            </div>
          </section>

          {/* ---------- Cupom ou vale-presente (RF09) ---------- */}
          <section className="bloco checkout__secao" aria-labelledby="titulo-cupom">
            <h2 id="titulo-cupom">Cupom ou vale-presente (opcional)</h2>

            {cupom ? (
              <div className="aviso aviso--sucesso cupom-aplicado" role="status">
                <Icone nome="check" tamanho={20} />
                <p>
                  <strong>Cupom válido: {cupom.codigo}</strong> ({CATEGORIAS_CUPOM[cupom.categoria]}
                  ): {descreverDesconto(cupom)}. Você economiza{" "}
                  <strong>{formatarPreco(desconto)}</strong>.
                </p>
                <button type="button" className="botao-link" onClick={() => setCupom(null)}>
                  Remover cupom
                </button>
              </div>
            ) : (
              // Um <form> próprio: Enter no campo aplica o cupom (e não confirma o pedido)
              <form className="cupom-form" onSubmit={aplicarCupom}>
                <div className="campo">
                  <label htmlFor="cupom">Código</label>
                  <div className="campo__caixa campo__caixa--icone">
                    <Icone nome="etiqueta" tamanho={20} className="campo__icone" />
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
                </div>
                <button type="submit" className="botao botao--contorno" disabled={conferindoCupom}>
                  {conferindoCupom ? "Conferindo..." : "Aplicar cupom"}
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
        <aside className="bloco resumo" aria-labelledby="titulo-resumo-pedido">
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
          <dl className="resumo__linhas">
            <div>
              <dt>Subtotal</dt>
              <dd>{formatarPreco(subtotal)}</dd>
            </div>
            {cupom && (
              <div>
                <dt>Cupom {cupom.codigo}</dt>
                <dd className="resumo__desconto">− {formatarPreco(desconto)}</dd>
              </div>
            )}
            <div>
              <dt>Frete{frete && ` (${frete.nome})`}</dt>
              <dd>{frete ? formatarPreco(frete.valor) : "a calcular"}</dd>
            </div>
            <div>
              <dt>Chassi</dt>
              <dd className={chassiValido ? "resumo__ok" : "resumo__depois"}>
                {chassiValido ? "informado" : "não informado"}
              </dd>
            </div>
            <div className="resumo__total">
              <dt>Total</dt>
              <dd>{formatarPreco(total)}</dd>
            </div>
          </dl>

          {/* RN-02: o documento é conferido de novo antes da primeira compra */}
          <p className="resumo__nota">
            <Icone nome="check" tamanho={16} /> Seu CPF/CNPJ é conferido antes da primeira compra.
          </p>

          <button
            type="button"
            className="botao botao--primario botao--grande botao--largo"
            onClick={confirmar}
            disabled={!frete || novoEndereco || enviando}
          >
            {enviando ? "Registrando pedido..." : "Continuar para pagamento"}
          </button>
          <p className="campo__dica">
            Você escolhe a forma de pagamento (cartão, Pix, boleto ou carteira digital) na próxima
            tela.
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
