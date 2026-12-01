import { formatarPreco } from "../utils/formatarPreco";

// Uma linha do carrinho (SOMENTE o visual).
// "item" é a peça com um campo a mais: { ...peca, quantidade }.
// Quem decide o que acontece ao aumentar, diminuir ou remover é a página.
const ItemCarrinho = ({ item, onAumentar, onDiminuir, onAlterar, onRemover }) => {
  const subtotal = item.preco * item.quantidade;
  const idQuantidade = `quantidade-${item.id}`;

  return (
    <li className="item-carrinho">
      <img className="item-carrinho__foto" src={item.foto} alt={item.nome} />

      <div className="item-carrinho__info">
        <h2 className="item-carrinho__nome">{item.nome}</h2>
        <p className="item-carrinho__preco">Preço unitário: {formatarPreco(item.preco)}</p>
      </div>

      <div className="item-carrinho__quantidade">
        <label htmlFor={idQuantidade}>Quantidade</label>
        <div className="contador">
          <button
            type="button"
            className="botao botao--secundario contador__botao"
            onClick={onDiminuir}
            aria-label={`Diminuir quantidade de ${item.nome}`}
          >
            −
          </button>
          <input
            id={idQuantidade}
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={item.quantidade}
            onChange={(evento) => onAlterar(Number(evento.target.value))}
          />
          <button
            type="button"
            className="botao botao--secundario contador__botao"
            onClick={onAumentar}
            aria-label={`Aumentar quantidade de ${item.nome}`}
          >
            +
          </button>
        </div>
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
