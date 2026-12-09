import Icone from "./Icone";

// Campo de formulário com rótulo, dica e mensagem de erro.
// Tudo que não é id/rotulo/erro/dica/icone vai direto para o <input> (type, value, onChange...).
// icone (opcional): nome de um ícone do Icone.jsx, desenhado dentro do campo, à esquerda
// (ex.: o envelope no e-mail do login, como no protótipo).
//
// aria-describedby liga o input à dica e ao erro: o leitor de tela lê os dois
// junto com o nome do campo.
const CampoTexto = ({ id, rotulo, erro, dica, icone, ...propsDoInput }) => {
  const idDica = dica ? `${id}-dica` : null;
  const idErro = erro ? `${id}-erro` : null;
  const descricao = [idDica, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className={icone ? "campo__caixa campo__caixa--icone" : "campo__caixa"}>
        {icone && <Icone nome={icone} tamanho={20} className="campo__icone" />}
        <input
          id={id}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
          {...propsDoInput}
        />
      </div>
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
