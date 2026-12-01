// Aviso mostrado quando o cliente adiciona uma peça que tem lado (RN-05),
// oferecendo também a peça do lado oposto.
const AvisoLadoOposto = ({ nomePeca, ladoOposto, onAdicionar, onRecusar }) => {
  return (
    // role="status" faz o leitor de tela anunciar o aviso quando ele aparecer
    <div className="aviso" role="status">
      <p className="aviso__texto">
        Você adicionou o {nomePeca}. Precisa também do lado {ladoOposto}?
      </p>
      <div className="aviso__botoes">
        <button type="button" className="botao botao--destaque" onClick={onAdicionar}>
          Sim, adicionar o lado {ladoOposto}
        </button>
        <button type="button" className="botao botao--secundario" onClick={onRecusar}>
          Não, obrigado
        </button>
      </div>
    </div>
  );
};

export default AvisoLadoOposto;
