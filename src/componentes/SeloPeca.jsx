import Icone from "./Icone";
import { estaAtiva } from "../utils/regrasCarrinho";

// Selos (etiquetas) que avisam o cliente sobre regras da peça.
// No cartão do catálogo eles ficam em cima da foto, como no protótipo (Tela 1).
// A situação do estoque fica no EstoquePeca, logo abaixo do preço.
const SeloPeca = ({ peca }) => {
  const inativa = !estaAtiva(peca);

  // Se a peça não tem nenhum selo, não desenha nada (evita uma <div> vazia)
  if (!peca.item_seguranca && !peca.lado && !inativa) {
    return null;
  }

  return (
    <div className="selos">
      {/* RF12: peça inativada pelo administrador */}
      {inativa && <span className="selo selo--inativa">Fora de linha</span>}

      {/* RN-03: item de segurança só é vendido em pares */}
      {peca.item_seguranca && (
        <span className="selo selo--par">
          <Icone nome="alerta" tamanho={14} /> Vendido em par
        </span>
      )}

      {/* RN-05: peça com lado (farol esquerdo, farol direito...) */}
      {peca.lado && (
        <span className="selo selo--lado">
          <Icone nome="setas" tamanho={14} /> Lado {peca.lado}
        </span>
      )}
    </div>
  );
};

export default SeloPeca;
