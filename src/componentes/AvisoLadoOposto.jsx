import Icone from "./Icone";
import { formatarPreco } from "../utils/formatarPreco";

// Aviso mostrado quando o cliente adiciona uma peça que tem lado (RN-05),
// oferecendo também a peça do lado oposto (caixa azul do protótipo, Tela 4).
// peca: a que está no carrinho; pecaOposta: a do outro lado.
const AvisoLadoOposto = ({ peca, pecaOposta, onAdicionar, onRecusar }) => {
  return (
    // role="status" faz o leitor de tela anunciar o aviso quando ele aparecer
    <div className="aviso aviso--info aviso-lado" role="status">
      <Icone nome="setas" tamanho={22} />
      <div className="aviso-lado__corpo">
        <p className="aviso-lado__texto">
          <strong>
            Você adicionou só o lado {peca.lado}: {peca.nome}.
          </strong>{" "}
          Precisa também da peça do lado {pecaOposta.lado}?
        </p>
        <p className="aviso-lado__oposta">
          {pecaOposta.nome} · {formatarPreco(pecaOposta.preco)} · {pecaOposta.estoque} em estoque
        </p>
        <div className="aviso__botoes">
          <button type="button" className="botao botao--primario" onClick={onAdicionar}>
            Adicionar lado {pecaOposta.lado}
          </button>
          <button type="button" className="botao botao--secundario" onClick={onRecusar}>
            Não, obrigado
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvisoLadoOposto;
