// Botões de página: « Anterior  1  2  3  Próxima »
// Não aparece quando tudo cabe numa página só.
const Paginacao = ({ paginaAtual, totalPaginas, onMudar }) => {
  if (totalPaginas <= 1) return null;

  // [1, 2, 3, ...] com um número para cada página
  const paginas = Array.from({ length: totalPaginas }, (_, i) => i + 1);

  return (
    <nav className="paginacao" aria-label="Páginas do catálogo">
      <button
        type="button"
        className="botao botao--secundario"
        onClick={() => onMudar(paginaAtual - 1)}
        disabled={paginaAtual === 1}
      >
        Anterior
      </button>

      <ul className="paginacao__lista">
        {paginas.map((numero) => (
          <li key={numero}>
            <button
              type="button"
              className={
                numero === paginaAtual
                  ? "botao botao--primario paginacao__numero"
                  : "botao botao--secundario paginacao__numero"
              }
              onClick={() => onMudar(numero)}
              // aria-current avisa o leitor de tela qual é a página atual
              aria-current={numero === paginaAtual ? "page" : undefined}
            >
              <span className="sr-only">Página </span>
              {numero}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="botao botao--secundario"
        onClick={() => onMudar(paginaAtual + 1)}
        disabled={paginaAtual === totalPaginas}
      >
        Próxima
      </button>
    </nav>
  );
};

export default Paginacao;
