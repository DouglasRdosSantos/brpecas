import { formatarPreco } from "../utils/formatarPreco";

// Resumo do carrinho: quantidade de itens e valor total.
const ResumoCarrinho = ({ itens }) => {
  // reduce percorre a lista somando: começa em 0 e vai acumulando cada subtotal
  const total = itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0);
  const quantidadeTotal = itens.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <aside className="resumo" aria-labelledby="titulo-resumo">
      <h2 id="titulo-resumo">Resumo do pedido</h2>
      <p>
        Itens: <strong>{quantidadeTotal}</strong>
      </p>
      <p className="resumo__total">
        Total: <strong>{formatarPreco(total)}</strong>
      </p>
    </aside>
  );
};

export default ResumoCarrinho;
