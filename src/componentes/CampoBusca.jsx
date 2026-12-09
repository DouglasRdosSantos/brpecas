import { useState } from "react";
import Icone from "./Icone";

// A partir de quantas letras as sugestões aparecem (RF04: "a partir do 3º caractere")
const MINIMO_LETRAS = 3;

// Campo de busca com autocompletar (RF04). Fica no cabeçalho, como no protótipo das telas.
// Ele só guarda o texto digitado; QUEM decide o que fazer é quem usa o campo:
// - onBuscar(texto): buscar (Enter ou a lupa);
// - sugerir(texto): devolve a lista de peças sugeridas (opcional);
// - onEscolher(peca): o que fazer quando o usuário escolhe uma sugestão.
// valorInicial: o texto que já estava buscado (vem do endereço da página).
//
// Acessibilidade: segue o padrão "combobox" da W3C. O foco fica SEMPRE no campo;
// as setas só mudam qual sugestão está marcada (aria-activedescendant),
// e o leitor de tela lê a sugestão marcada.
const CampoBusca = ({ valorInicial = "", onBuscar, sugerir, onEscolher }) => {
  const [texto, setTexto] = useState(valorInicial);
  const [aberto, setAberto] = useState(false);
  const [marcada, setMarcada] = useState(-1); // índice da sugestão marcada (-1 = nenhuma)

  // As sugestões são calculadas a cada renderização a partir do texto:
  // não precisam de um useState só para elas
  const termo = texto.trim();
  const sugestoes = sugerir && termo.length >= MINIMO_LETRAS ? sugerir(termo) : [];
  const mostrar = aberto && sugestoes.length > 0;

  const fechar = () => {
    setAberto(false);
    setMarcada(-1);
  };

  const escolher = (peca) => {
    fechar();
    onEscolher(peca);
  };

  const enviar = (evento) => {
    evento.preventDefault(); // impede o navegador de recarregar a página
    // Enter com uma sugestão marcada abre a peça; sem sugestão marcada, faz a busca
    if (mostrar && marcada >= 0) {
      escolher(sugestoes[marcada]);
      return;
    }
    fechar();
    onBuscar(termo);
  };

  // Como o campo agora fica no cabeçalho (em todas as páginas), apagar o texto
  // NÃO dispara uma busca sozinho: só Enter ou a lupa buscam
  const digitar = (evento) => {
    setTexto(evento.target.value);
    setAberto(true);
    setMarcada(-1);
  };

  const teclar = (evento) => {
    if (sugestoes.length === 0) return;

    if (evento.key === "ArrowDown") {
      evento.preventDefault(); // sem isso o cursor pularia para o fim do texto
      setAberto(true);
      setMarcada((marcada + 1) % sugestoes.length); // depois da última, volta à primeira
    } else if (evento.key === "ArrowUp") {
      evento.preventDefault();
      setAberto(true);
      setMarcada(marcada <= 0 ? sugestoes.length - 1 : marcada - 1);
    } else if (evento.key === "Escape" && mostrar) {
      evento.preventDefault(); // no campo "search", o Esc apagaria o texto
      fechar();
    }
  };

  const idMarcada = mostrar && marcada >= 0 ? `sugestao-${sugestoes[marcada].id}` : undefined;

  return (
    // Usar <form> permite buscar apertando Enter, sem código extra
    <form className="busca" onSubmit={enviar} role="search">
      {/* O rótulo fica escondido na tela (a lupa e o texto de exemplo já mostram para que serve),
          mas o leitor de tela continua lendo o nome do campo */}
      <label htmlFor="campo-busca" className="sr-only">
        Buscar peça pelo nome, marca ou código
      </label>
      <div className="busca__campo">
        {/* A lupa é o botão de buscar (também dá para apertar Enter) */}
        <button type="submit" className="busca__botao">
          <Icone nome="busca" tamanho={22} />
          <span className="sr-only">Buscar</span>
        </button>
        <input
          id="campo-busca"
          type="search"
          placeholder="Busque por peça, marca ou código"
          value={texto}
          onChange={digitar}
          onKeyDown={teclar}
          onBlur={fechar}
          autoComplete="off" // desliga as sugestões do próprio navegador
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mostrar}
          aria-controls="busca-sugestoes"
          aria-activedescendant={idMarcada}
          aria-describedby={sugerir ? "busca-dica" : undefined}
        />

        {mostrar && (
          <ul id="busca-sugestoes" className="busca__sugestoes" role="listbox" aria-label="Sugestões">
            {sugestoes.map((peca, indice) => (
              <li
                key={peca.id}
                id={`sugestao-${peca.id}`}
                role="option"
                aria-selected={indice === marcada}
                className="busca__sugestao"
                // onMouseDown + preventDefault: o campo não perde o foco ao clicar
                // (senão o onBlur fecharia a lista antes do clique contar)
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => escolher(peca)}
                onMouseEnter={() => setMarcada(indice)}
              >
                <span className="busca__sugestao-nome">{peca.nome}</span>
                <span className="busca__sugestao-info">
                  {peca.codigo} · {peca.marca}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {sugerir && (
        <p id="busca-dica" className="sr-only">
          Digite {MINIMO_LETRAS} letras ou mais para ver sugestões. Use as setas para escolher.
        </p>
      )}
      {/* Avisa o leitor de tela quantas sugestões apareceram */}
      <p className="sr-only" role="status">
        {mostrar ? `${sugestoes.length} sugestões disponíveis` : ""}
      </p>
    </form>
  );
};

export default CampoBusca;
