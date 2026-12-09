import { useState } from "react";
import CamposCartao, { CartoesDeTeste } from "./CamposCartao";
import CampoTexto from "./CampoTexto";
import Icone from "./Icone";
import { formatarPreco } from "../utils/formatarPreco";
import {
  APELIDO_MAXIMO,
  MAX_CARTOES,
  cartaoVencido,
  opcoesParcelas,
  tamanhoCVV,
  validarApelido,
  validarCVV,
  validarDadosCartao,
} from "../utils/cartao";

const NOVO = "novo"; // valor do radio "Usar outro cartão"
const CAMPOS = ["numero", "nome", "validade", "cvv", "apelido"]; // ordem do foco quando há erro

// Primeiro cartão salvo que ainda vale; sem nenhum, começa no "cartão novo"
const escolhaInicial = (cartoes) => cartoes.find((c) => !cartaoVencido(c))?.id ?? NOVO;

// Formulário do cartão de crédito. Não paga nada sozinho: valida e chama o onPagar,
// que devolve { ok, erro }. Se não deu certo, os dados continuam preenchidos (RNF08),
// menos o CVV, que é apagado por segurança.
// cartoesSalvos (RF10): a pessoa pode pagar com um deles digitando só o CVV.
const FormCartao = ({ total, processando, onPagar, cartoesSalvos = [] }) => {
  const [escolha, setEscolha] = useState(() => escolhaInicial(cartoesSalvos));
  const [dados, setDados] = useState({
    numero: "",
    nome: "",
    validade: "",
    cvv: "",
    parcelas: "1",
    salvar: false,
    apelido: "",
  });
  const [erros, setErros] = useState({});

  const cartaoEscolhido = cartoesSalvos.find((c) => c.id === escolha);
  const parcelas = opcoesParcelas(total);
  const podeSalvar = cartoesSalvos.length < MAX_CARTOES;

  const alterar = (campo, valor) => setDados((atual) => ({ ...atual, [campo]: valor }));

  const escolher = (valor) => {
    setEscolha(valor);
    setErros({});
    alterar("cvv", ""); // o CVV é de um cartão só: troca de cartão, apaga
  };

  const validar = () => {
    if (cartaoEscolhido) {
      return validarCVV(dados.cvv, cartaoEscolhido.bandeira)
        ? {}
        : { cvv: `O código de segurança tem ${tamanhoCVV(cartaoEscolhido.bandeira)} números.` };
    }
    const novos = validarDadosCartao(dados);
    if (dados.salvar && validarApelido(dados.apelido)) novos.apelido = validarApelido(dados.apelido);
    return novos;
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    if (processando) return;

    const novosErros = validar();
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      const primeiro = CAMPOS.find((campo) => novosErros[campo]);
      document.getElementById(`cartao-${primeiro}`)?.focus();
      return;
    }

    // Cartão salvo: manda só qual cartão e o CVV. Cartão novo: os dados digitados.
    const resultado = await onPagar(
      cartaoEscolhido
        ? { cartaoId: cartaoEscolhido.id, cvv: dados.cvv, parcelas: dados.parcelas }
        : { ...dados, salvar: podeSalvar && dados.salvar }
    );
    if (resultado && !resultado.ok) {
      // Os outros campos ficam como a pessoa deixou
      alterar("cvv", "");
    }
  };

  return (
    <form className="form-pagamento" onSubmit={enviar} noValidate aria-label="Cartão de crédito">
      {cartoesSalvos.length > 0 && (
        // Cartões salvos em "cartões" clicáveis, como no protótipo (Tela 6).
        // O radio fica escondido na tela (sr-only), mas continua funcionando no teclado.
        <fieldset className="cartoes-escolha" disabled={processando}>
          <legend>Qual cartão?</legend>
          {cartoesSalvos.map((cartao) => {
            const vencido = cartaoVencido(cartao);
            return (
              <label key={cartao.id} className="opcao-cartao opcao-cartao--linha">
                <input
                  type="radio"
                  name="cartao-escolha"
                  className="sr-only"
                  checked={escolha === cartao.id}
                  disabled={vencido}
                  onChange={() => escolher(cartao.id)}
                />
                {/* Marca da bandeira desenhada com texto (sem usar o logotipo de verdade) */}
                <span className="bandeira" aria-hidden="true">
                  {cartao.bandeira}
                </span>
                <span className="opcao-cartao__texto">
                  <strong>{cartao.apelido}</strong>
                  {cartao.bandeira} final {cartao.final} · validade {cartao.validade}
                  {vencido && " · vencido (atualize em Meus cartões)"}
                </span>
              </label>
            );
          })}
          <label className="opcao-cartao opcao-cartao--novo">
            <input
              type="radio"
              name="cartao-escolha"
              className="sr-only"
              checked={escolha === NOVO}
              onChange={() => escolher(NOVO)}
            />
            <Icone nome="mais" tamanho={20} /> Novo cartão
          </label>
        </fieldset>
      )}

      {cartaoEscolhido ? (
        <CampoTexto
          id="cartao-cvv"
          rotulo={`Código de segurança (CVV) do cartão final ${cartaoEscolhido.final}`}
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          value={dados.cvv}
          onChange={(e) => alterar("cvv", e.target.value.replace(/\D/g, ""))}
          dica="O CVV não fica salvo: por segurança, pedimos em toda compra."
          erro={erros.cvv}
        />
      ) : (
        <>
          <CamposCartao prefixo="cartao" dados={dados} alterar={alterar} erros={erros} />

          {podeSalvar && (
            <label className="campo campo--checkbox">
              <input
                type="checkbox"
                checked={dados.salvar}
                onChange={(e) => alterar("salvar", e.target.checked)}
              />
              Salvar este cartão para as próximas compras
            </label>
          )}
          {podeSalvar && dados.salvar && (
            <CampoTexto
              id="cartao-apelido"
              rotulo="Apelido do cartão (opcional)"
              maxLength={APELIDO_MAXIMO}
              placeholder="Ex.: Cartão da oficina"
              value={dados.apelido}
              onChange={(e) => alterar("apelido", e.target.value)}
              dica="Guardamos só um código do gateway, a bandeira, a validade e os 4 últimos números. Nunca o número completo nem o CVV."
              erro={erros.apelido}
            />
          )}
        </>
      )}

      <div className="campo">
        <label htmlFor="cartao-parcelas">Parcelas</label>
        <select
          id="cartao-parcelas"
          value={dados.parcelas}
          onChange={(e) => alterar("parcelas", e.target.value)}
        >
          {parcelas.map((opcao) => (
            <option key={opcao.vezes} value={opcao.vezes}>
              {opcao.vezes}x de {formatarPreco(opcao.valor)} sem juros
            </option>
          ))}
        </select>
      </div>

      <p className="aviso aviso--neutro">
        <Icone nome="cadeado" tamanho={20} />
        <span>
          Seus dados vão direto para o gateway de pagamento (simulado). A BRPeças guarda só a
          bandeira, a validade e os 4 últimos números, nunca o número completo nem o CVV.
        </span>
      </p>

      <button
        type="submit"
        className="botao botao--primario botao--grande botao--largo"
        disabled={processando}
      >
        {processando ? "Processando pagamento..." : `Pagar ${formatarPreco(total)}`}
      </button>

      {!cartaoEscolhido && <CartoesDeTeste />}
    </form>
  );
};

export default FormCartao;
