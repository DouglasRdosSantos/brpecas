import CampoTexto from "./CampoTexto";
import { detectarBandeira, formatarNumeroCartao, formatarValidade } from "../utils/cartao";
import { CARTOES_DE_TESTE } from "../utils/gatewaySimulado";

// Campos de um cartão novo: número, nome, validade e CVV.
// Usado no pagamento (FormCartao) e no cadastro de cartão (Meus cartões, RF10).
// prefixo: começo dos ids ("cartao" vira "cartao-numero", "cartao-nome"...).
// alterar(campo, valor): avisa quem usa o componente, que guarda os dados.
const CamposCartao = ({ prefixo, dados, alterar, erros }) => {
  const bandeira = detectarBandeira(dados.numero);

  return (
    <>
      <CampoTexto
        id={`${prefixo}-numero`}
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
        id={`${prefixo}-nome`}
        rotulo="Nome impresso no cartão"
        autoComplete="cc-name"
        value={dados.nome}
        onChange={(e) => alterar("nome", e.target.value.toUpperCase())}
        erro={erros.nome}
      />
      <div className="form-pagamento__linha">
        <CampoTexto
          id={`${prefixo}-validade`}
          rotulo="Validade"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          value={dados.validade}
          onChange={(e) => alterar("validade", formatarValidade(e.target.value))}
          erro={erros.validade}
        />
        <CampoTexto
          id={`${prefixo}-cvv`}
          rotulo="Código de segurança (CVV)"
          inputMode="numeric"
          autoComplete="cc-csc"
          maxLength={4}
          value={dados.cvv}
          onChange={(e) => alterar("cvv", e.target.value.replace(/\D/g, ""))}
          erro={erros.cvv}
        />
      </div>
    </>
  );
};

// Caixa com os números de teste do gateway simulado
export const CartoesDeTeste = () => (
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
);

export default CamposCartao;
