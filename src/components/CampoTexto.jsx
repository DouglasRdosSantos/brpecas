// Campo de formulário com rótulo, dica e mensagem de erro.
// Tudo que não é id/rotulo/erro/dica vai direto para o <input> (type, value, onChange...).
//
// aria-describedby liga o input à dica e ao erro: o leitor de tela lê os dois
// junto com o nome do campo.
const CampoTexto = ({ id, rotulo, erro, dica, ...propsDoInput }) => {
  const idDica = dica ? `${id}-dica` : null;
  const idErro = erro ? `${id}-erro` : null;
  const descricao = [idDica, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
        {...propsDoInput}
      />
      {dica && (
        <p id={idDica} className="campo__dica">
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} className="campo__erro">
          {erro}
        </p>
      )}
    </div>
  );
};

export default CampoTexto;
