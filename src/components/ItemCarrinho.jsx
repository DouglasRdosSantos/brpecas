import { useState } from "react";
import FotoPeca from "./FotoPeca";
import { formatarPreco } from "../utils/formatarPreco";
import {
  ajustarQuantidade,
  motivoAjuste,
  passoQuantidade,
  quantidadeMaxima,
} from "../utils/regrasCarrinho";

// Uma linha do carrinho.
// "item" é a peça com um campo a mais: { ...peca, quantidade }.
// onAlterar(quantidade) troca a quantidade e devolve a quantidade que ficou valendo.
const ItemCarrinho = ({ item, onAlterar, onRemover }) => {
  // Texto do campo enquanto o cliente digita. null = não está digitando,
  // e o campo mostra a quantidade do carrinho.
  const [texto, setTexto] = useState(null);
  // Explicação quando a quantidade digitada precisou ser ajustada
  const [dica, setDica] = useState("");

  const passo = passoQuantidade(item);
  const maxima = quantidadeMaxima(item);
  const subtotal = item.preco * item.quantidade;
  const idQuantidade = `quantidade-${item.id}`;
  const idDica = `dica-${item.id}`;

  const mudarQuantidade = (desejada) => {
    const final = onAlterar(desejada);
    setDica(motivoAjuste(item, desejada, final));
  };

  // Enquanto digita: se o número já é válido, atualiza na hora (o subtotal muda junto).
  // Se não é válido (ex.: 3 num item vendido em pares), espera o cliente sair do campo,
  // porque ele pode estar no meio da digitação (quer 30 e digitou só o 3).
  const digitar = (evento) => {
    const valor = evento.target.value;
    setTexto(valor);

    if (valor !== "" && ajustarQuantidade(item, valor) === Number(valor)) {
      onAlterar(Number(valor));
      setDica("");
    }
  };

  // Ao sair do campo (ou apertar Enter), aplica as regras no que foi digitado
  const confirmarDigitacao = () => {
    if (texto === null) return;
    mudarQuantidade(texto);
    setTexto(null);
  };

  return (
    <li className="item-carrinho">
      <FotoPeca className="item-carrinho__foto" src={item.foto} alt={item.nome} />

      <div className="item-carrinho__info">
        <h2 className="item-carrinho__nome">{item.nome}</h2>
        <p className="item-carrinho__preco">Preço unitário: {formatarPreco(item.preco)}</p>
        <p className="item-carrinho__regra">
          {item.item_seguranca && "Vendido em pares. "}
          Máximo: {maxima} {maxima === 1 ? "unidade" : "unidades"}.
        </p>
      </div>

      <div className="item-carrinho__quantidade">
        <label htmlFor={idQuantidade}>Quantidade</label>
        <div className="contador">
          <button
            type="button"
            className="botao botao--secundario contador__botao"
            onClick={() => mudarQuantidade(item.quantidade - passo)}
            disabled={item.quantidade <= passo}
            aria-label={`Diminuir quantidade de ${item.nome}`}
          >
            −
          </button>
          <input
            id={idQuantidade}
            type="number"
            min={passo}
            max={maxima}
            step={passo}
            inputMode="numeric"
            value={texto ?? item.quantidade}
            onChange={digitar}
            onBlur={confirmarDigitacao}
            onKeyDown={(evento) => evento.key === "Enter" && confirmarDigitacao()}
            aria-describedby={dica ? idDica : undefined}
          />
          <button
            type="button"
            className="botao botao--secundario contador__botao"
            onClick={() => mudarQuantidade(item.quantidade + passo)}
            disabled={item.quantidade >= maxima}
            aria-label={`Aumentar quantidade de ${item.nome}`}
          >
            +
          </button>
        </div>
        {/* role="status" faz o leitor de tela ler a explicação quando ela aparece */}
        <p id={idDica} className="item-carrinho__dica" role="status">
          {dica}
        </p>
      </div>

      <p className="item-carrinho__subtotal">
        Subtotal: <strong>{formatarPreco(subtotal)}</strong>
      </p>

      <button type="button" className="botao botao--perigo" onClick={onRemover}>
        Remover<span className="sr-only"> {item.nome} do carrinho</span>
      </button>
    </li>
  );
};

export default ItemCarrinho;
