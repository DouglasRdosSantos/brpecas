import { formatarPreco } from "../utils/formatarPreco";

// Resumo do carrinho (cartão "Resumo do pedido" do protótipo, Tela 4).
// O frete e o cupom só são calculados nas próximas etapas, então aqui
// o total é igual ao subtotal.
// "children": o que vier dentro dele (ex.: o botão Continuar) aparece no fim.
const ResumoCarrinho = ({ itens, children }) => {
  // reduce percorre a lista somando: começa em 0 e vai acumulando cada subtotal
  const total = itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0);
  const quantidadeTotal = itens.reduce((soma, item) => soma + item.quantidade, 0);

  return (
    <aside className="bloco resumo" aria-labelledby="titulo-resumo">
      <h2 id="titulo-resumo">Resumo do pedido</h2>
      <dl className="resumo__linhas">
        <div>
          <dt>
            Subtotal ({quantidadeTotal} {quantidadeTotal === 1 ? "unidade" : "unidades"})
          </dt>
          <dd>{formatarPreco(total)}</dd>
        </div>
        <div>
          <dt>Frete</dt>
          <dd className="resumo__depois">calculado na entrega</dd>
        </div>
        <div>
          <dt>Cupom</dt>
          <dd className="resumo__depois">aplicado no pagamento</dd>
        </div>
        <div className="resumo__total">
          <dt>Total</dt>
          <dd>{formatarPreco(total)}</dd>
        </div>
      </dl>
      {children}
    </aside>
  );
};

export default ResumoCarrinho;
