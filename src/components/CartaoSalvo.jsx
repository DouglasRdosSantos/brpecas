import { useEffect, useRef, useState } from "react";
import CampoTexto from "./CampoTexto";
import MensagemErro from "./MensagemErro";
import {
  APELIDO_MAXIMO,
  cartaoVencido,
  formatarValidade,
  validarApelido,
  validarValidade,
} from "../utils/cartao";

// Um cartão salvo na tela "Meus cartões" (RF10).
// modo "ver": só os dados. "editar": apelido e validade. "remover": pede a confirmação.
// onAlterar(id, { apelido, validade }) e onRemover(id) devolvem { ok, erro }.
const CartaoSalvo = ({ cartao, onAlterar, onRemover }) => {
  const [modo, setModo] = useState("ver");
  const [form, setForm] = useState({ apelido: cartao.apelido, validade: cartao.validade });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const botaoEditar = useRef(null);
  const botaoRemover = useRef(null);

  const vencido = cartaoVencido(cartao);
  const id = cartao.id;

  // Ao abrir a edição ou a confirmação, o foco vai para lá (teclado e leitor de tela)
  useEffect(() => {
    if (modo === "editar") document.getElementById(`apelido-${id}`)?.focus();
    if (modo === "remover") document.getElementById(`manter-${id}`)?.focus(); // o botão seguro
  }, [modo, id]);

  // Fecha o painel e devolve o foco ao botão que o abriu
  const fechar = (botao) => {
    setModo("ver");
    setErros({});
    setErro("");
    botao.current?.focus();
  };

  const abrirEdicao = () => {
    if (modo === "editar") return fechar(botaoEditar);
    setForm({ apelido: cartao.apelido, validade: cartao.validade });
    setErros({});
    setErro("");
    setModo("editar");
  };

  const abrirRemocao = () => {
    if (modo === "remover") return fechar(botaoRemover);
    setErro("");
    setModo("remover");
  };

  const salvar = async (evento) => {
    evento.preventDefault();
    const novos = {};
    if (validarApelido(form.apelido)) novos.apelido = validarApelido(form.apelido);
    if (!validarValidade(form.validade)) novos.validade = "Validade inválida ou vencida (use MM/AA).";
    setErros(novos);
    if (Object.keys(novos).length > 0) {
      document.getElementById(`${novos.apelido ? "apelido" : "validade"}-${id}`)?.focus();
      return;
    }

    setSalvando(true);
    const resultado = await onAlterar(id, form);
    setSalvando(false);
    if (resultado.ok) fechar(botaoEditar);
    else setErro(resultado.erro);
  };

  const remover = async () => {
    setSalvando(true);
    const resultado = await onRemover(id);
    // Deu certo: este item some da lista (a página cuida do foco e do aviso)
    if (!resultado.ok) {
      setSalvando(false);
      setErro(resultado.erro);
    }
  };

  return (
    <li className="cartao-salvo">
      <div className="cartao-salvo__dados">
        <p className="cartao-salvo__apelido">{cartao.apelido}</p>
        <p>
          {cartao.bandeira} <span aria-hidden="true">•••• </span>
          <span className="sr-only">final </span>
          {cartao.final}
        </p>
        <p>
          Validade {cartao.validade}{" "}
          {vencido && <span className="selo selo--vencido">Vencido</span>}
        </p>
      </div>

      <div className="cartao-salvo__botoes">
        <button
          ref={botaoEditar}
          type="button"
          className="botao botao--secundario"
          aria-expanded={modo === "editar"}
          aria-controls={`painel-${id}`}
          onClick={abrirEdicao}
        >
          Editar<span className="sr-only"> o cartão {cartao.apelido}</span>
        </button>
        <button
          ref={botaoRemover}
          type="button"
          className="botao botao--perigo"
          aria-expanded={modo === "remover"}
          aria-controls={`painel-${id}`}
          onClick={abrirRemocao}
        >
          Remover<span className="sr-only"> o cartão {cartao.apelido}</span>
        </button>
      </div>

      <div id={`painel-${id}`} className="cartao-salvo__painel">
        {modo === "editar" && (
          <form onSubmit={salvar} noValidate aria-label={`Editar o cartão ${cartao.apelido}`}>
            <p className="campo__dica">
              Só dá para mudar o apelido e a validade. Para outro número, cadastre um cartão novo.
            </p>
            <div className="form-pagamento__linha">
              <CampoTexto
                id={`apelido-${id}`}
                rotulo="Apelido"
                maxLength={APELIDO_MAXIMO}
                value={form.apelido}
                onChange={(e) => setForm({ ...form, apelido: e.target.value })}
                erro={erros.apelido}
              />
              <CampoTexto
                id={`validade-${id}`}
                rotulo="Validade"
                inputMode="numeric"
                placeholder="MM/AA"
                value={form.validade}
                onChange={(e) => setForm({ ...form, validade: formatarValidade(e.target.value) })}
                erro={erros.validade}
              />
            </div>
            {erro && <MensagemErro mensagem={erro} />}
            <div className="caixa-centro__botoes">
              <button type="submit" className="botao botao--primario" disabled={salvando}>
                {salvando ? "Salvando..." : "Salvar"}
              </button>
              <button type="button" className="botao botao--secundario" onClick={() => fechar(botaoEditar)}>
                Cancelar
              </button>
            </div>
          </form>
        )}

        {modo === "remover" && (
          <div className="cartao-salvo__confirmar">
            <p id={`pergunta-${id}`}>
              Remover o cartão <strong>{cartao.apelido}</strong>? Para usá-lo de novo, você vai precisar
              digitar todos os dados.
            </p>
            {erro && <MensagemErro mensagem={erro} />}
            <div className="caixa-centro__botoes">
              <button
                type="button"
                className="botao botao--perigo"
                aria-describedby={`pergunta-${id}`}
                disabled={salvando}
                onClick={remover}
              >
                {salvando ? "Removendo..." : "Sim, remover"}
              </button>
              <button
                id={`manter-${id}`}
                type="button"
                className="botao botao--secundario"
                aria-describedby={`pergunta-${id}`}
                onClick={() => fechar(botaoRemover)}
              >
                Não, manter
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
};

export default CartaoSalvo;
