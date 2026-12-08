import { estaAtiva } from "../utils/regrasCarrinho";

// Selos (etiquetas) que avisam o cliente sobre regras da peça.
const SeloPeca = ({ peca }) => {
  const semEstoque = peca.estoque === 0;
  const inativa = !estaAtiva(peca);

  // Se a peça não tem nenhum selo, não desenha nada (evita uma <div> vazia)
  if (!peca.item_seguranca && !semEstoque && !peca.lado && !inativa) {
    return null;
  }

  return (
    <div className="selos">
      {/* RF12: peça inativada pelo administrador */}
      {inativa && <span className="selo selo--inativa">Fora de linha</span>}

      {/* RN-03: item de segurança só é vendido em pares */}
      {peca.item_seguranca && <span className="selo selo--par">Vende em par</span>}

      {/* Comparamos com === 0 de propósito: "{peca.estoque && ...}" mostraria um "0" solto na tela */}
      {semEstoque && <span className="selo selo--sem-estoque">Sem estoque</span>}

      {peca.lado && <span className="selo selo--lado">Lado {peca.lado}</span>}
    </div>
  );
};

export default SeloPeca;
