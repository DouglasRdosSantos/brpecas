// Situação do estoque com uma bolinha colorida, como no protótipo (Tela 1):
// verde "em estoque", âmbar "Últimas N unidades" e vermelho "Sem estoque".
// A cor nunca é a única pista: o texto sempre diz a situação (acessibilidade).
import { estaAtiva } from "../utils/regrasCarrinho";

// Com até 3 unidades, avisamos que estão acabando
const POUCAS_UNIDADES = 3;

const EstoquePeca = ({ peca, completo = false }) => {
  const estoque = Number(peca.estoque) || 0;

  let tipo = "ok";
  let texto = completo ? `${estoque} unidades em estoque` : `em estoque · ${estoque} un.`;

  if (!estaAtiva(peca)) {
    tipo = "sem";
    texto = "Fora de linha";
  } else if (estoque === 0) {
    tipo = "sem";
    texto = "Sem estoque";
  } else if (estoque <= POUCAS_UNIDADES) {
    tipo = "pouco";
    texto = estoque === 1 ? "Última unidade" : `Últimas ${estoque} unidades`;
  }

  return <p className={`estoque estoque--${tipo}`}>{texto}</p>;
};

export default EstoquePeca;
