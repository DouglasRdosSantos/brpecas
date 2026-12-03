import { useState } from "react";
import CampoTexto from "./CampoTexto";
import { formatarPreco } from "../utils/formatarPreco";
import {
  detectarBandeira,
  formatarNumeroCartao,
  formatarValidade,
  opcoesParcelas,
  tamanhoCVV,
  validarCVV,
  validarNumeroCartao,
  validarValidade,
} from "../utils/cartao";
import { CARTOES_DE_TESTE } from "../utils/gatewaySimulado";

const CAMPOS = ["numero", "nome", "validade", "cvv"];

// Formulário do cartão de crédito. Não paga nada sozinho: valida e chama o onPagar,
// que devolve { ok, erro }. Se não deu certo, os dados continuam preenchidos (RNF08),
// menos o CVV, que é apagado por segurança.
const FormCartao = ({ total, processando, onPagar }) => {
  const [dados, setDados] = useState({ numero: "", nome: "", validade: "", cvv: "", parcelas: "1" });
  const [erros, setErros] = useState({});

  const bandeira = detectarBandeira(dados.numero);
  const parcelas = opcoesParcelas(total);

  const alterar = (campo, valor) => setDados({ ...dados, [campo]: valor });

  const validar = () => {
    const novos = {};
    if (!validarNumeroCartao(dados.numero) || !bandeira) novos.numero = "Número de cartão inválido.";
    if (dados.nome.trim().length < 3) novos.nome = "Informe o nome como está no cartão.";
    if (!validarValidade(dados.validade)) novos.validade = "Validade inválida ou vencida (use MM/AA).";
    if (!validarCVV(dados.cvv, bandeira)) {
      novos.cvv = `O código de segurança tem ${tamanhoCVV(bandeira)} números.`;
    }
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

    const resultado = await onPagar(dados);
    if (resultado && !resultado.ok) {
      // "atual =>": os outros campos ficam como a pessoa deixou
      setDados((atual) => ({ ...atual, cvv: "" }));
    }
  };

  return (
    <form className="form-pagamento" onSubmit={enviar} noValidate aria-label="Cartão de crédito">
      <CampoTexto
        id="cartao-numero"
        rotulo="Número do cartão"
        inputMode="numeric"
        autoComplete="cc-number"
        placeholder="0000 0000 0000 0000"
        value={dados.numero}
        onChange={(e) => alterar("numero", formatarNumeroCartao(e.target.value))}
        dica={bandeira ? `Bandeira: ${bandeira}` : undefined}
        erro={erros.numero}
      />
      <CampoTexto
        id="cartao-nome"
        rotulo="Nome impresso no cartão"
        autoComplete="cc-name"
        value={dados.nome}
        onChange={(e) => alterar("nome", e.target.value.toUpperCase())}
        erro={erros.nome}
      />
      <div className="form-pagamento__linha">
        <CampoTexto
          id="cartao-validade"
          rotulo="Validade"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          value={dados.validade}
          onChange={(e) => alterar("validade", formatarValidade(e.target.value))}
          erro={erros.validade}
        />
        <CampoTexto
          id="cartao-cvv"
          rotulo="Código de segurança (CVV)"
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          value={dados.cvv}
          onChange={(e) => alterar("cvv", e.target.value.replace(/\D/g, ""))}
          erro={erros.cvv}
        />
      </div>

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

      <button type="submit" className="botao botao--destaque" disabled={processando}>
        {processando ? "Processando..." : `Pagar ${formatarPreco(total)}`}
      </button>

      <details className="cartoes-teste">
        <summary>Cartões de teste (simulação)</summary>
        <p>Use qualquer nome, uma validade futura e qualquer CVV.</p>
        <ul>
          {CARTOES_DE_TESTE.map((cartao) => (
            <li key={cartao.numero}>
              <code>{cartao.numero}</code>: {cartao.resultado}
            </li>
          ))}
        </ul>
      </details>
    </form>
  );
};

export default FormCartao;
