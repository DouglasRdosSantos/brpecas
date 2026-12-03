import { useState } from "react";

// Campo de busca. Ele só guarda o texto digitado; QUEM decide o que fazer
// com a busca é a página, que recebe o texto pela função onBuscar.
// valorInicial: o texto que já estava buscado (vem do endereço da página).
const CampoBusca = ({ valorInicial = "", onBuscar }) => {
  const [texto, setTexto] = useState(valorInicial);

  const enviar = (evento) => {
    evento.preventDefault(); // impede o navegador de recarregar a página
    onBuscar(texto.trim());
  };

  const digitar = (evento) => {
    const valor = evento.target.value;
    setTexto(valor);
    // Apagou tudo (ou clicou no "x" do campo)? Mostra todas as peças de novo,
    // sem precisar clicar em Buscar.
    if (valor === "") onBuscar("");
  };

  return (
    // Usar <form> permite buscar apertando Enter, sem código extra
    <form className="busca" onSubmit={enviar} role="search">
      <label htmlFor="campo-busca">Buscar peça pelo nome ou código</label>
      <div className="busca__linha">
        <input
          id="campo-busca"
          type="search"
          placeholder="Ex.: amortecedor ou AMT-1020"
          value={texto}
          onChange={digitar}
        />
        <button type="submit" className="botao botao--primario">
          Buscar
        </button>
      </div>
    </form>
  );
};

export default CampoBusca;
