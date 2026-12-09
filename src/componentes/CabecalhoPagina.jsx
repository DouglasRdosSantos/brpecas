// Título padrão de todas as páginas. Usa <h1> porque cada página
// deve ter um título principal (ajuda o leitor de tela e o Google).
const CabecalhoPagina = ({ titulo, subtitulo }) => {
  return (
    <div className="cabecalho-pagina">
      <h1>{titulo}</h1>
      {/* O subtítulo é opcional: só aparece se for informado */}
      {subtitulo && <p className="cabecalho-pagina__subtitulo">{subtitulo}</p>}
    </div>
  );
};

export default CabecalhoPagina;
