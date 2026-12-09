import Icone from "./Icone";

// As 5 etapas da compra, no topo do carrinho, do checkout e do pagamento (protótipo, Telas 4 a 7).
// Etapas já feitas ficam verdes com um "✓"; a atual fica azul; as próximas, cinza.
const ETAPAS = ["Carrinho", "Identificação", "Entrega", "Pagamento", "Confirmação"];

// atual: número da etapa em que o cliente está (1 a 5)
const EtapasCompra = ({ atual }) => (
  <nav aria-label="Etapas da compra" className="etapas">
    <ol>
      {ETAPAS.map((nome, indice) => {
        const numero = indice + 1;
        let situacao = "proxima";
        if (numero < atual) situacao = "feita";
        if (numero === atual) situacao = "atual";

        return (
          <li
            key={nome}
            className={`etapas__item etapas__item--${situacao}`}
            // aria-current="step": o leitor de tela diz "etapa atual"
            aria-current={situacao === "atual" ? "step" : undefined}
          >
            <span className="etapas__numero" aria-hidden="true">
              {situacao === "feita" ? <Icone nome="check" tamanho={16} /> : numero}
            </span>
            <span className="etapas__nome">
              {nome}
              {situacao === "feita" && <span className="sr-only"> (concluída)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  </nav>
);

export default EtapasCompra;
