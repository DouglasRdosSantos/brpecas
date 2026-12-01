import { useState } from "react";

// Campo de busca. Ele só guarda o texto digitado; QUEM decide o que fazer
// com a busca é a página, que recebe o texto pela função onBuscar.
const CampoBusca = ({ onBuscar }) => {
  const [texto, setTexto] = useState("");

  const enviar = (evento) => {
    evento.preventDefault(); // impede o navegador de recarregar a página
    onBuscar(texto.trim());
  };

  return (
    // Usar <form> permite buscar apertando Enter, sem código extra
    <form className="busca" onSubmit={enviar} role="search">
      <label htmlFor="campo-busca">Buscar peça pelo nome</label>
      <div className="busca__linha">
        <input
          id="campo-busca"
          type="search"
          placeholder="Ex.: amortecedor"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
        />
        <button type="submit" className="botao botao--primario">
          Buscar
        </button>
      </div>
    </form>
  );
};

export default CampoBusca;
