import { useState } from "react";

// Campo de senha com o botão de "olho" para mostrar ou esconder (RF02, RF03).
// A senha começa escondida. "regras" é opcional: a lista do regrasSenha(),
// mostrada embaixo do campo e marcada conforme a pessoa digita.
const CampoSenha = ({ id, rotulo, erro, regras, ...propsDoInput }) => {
  const [visivel, setVisivel] = useState(false);

  const idRegras = regras ? `${id}-regras` : null;
  const idErro = erro ? `${id}-erro` : null;
  const descricao = [idRegras, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>

      <div className="campo-senha">
        <input
          id={id}
          type={visivel ? "text" : "password"}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descricao}
          {...propsDoInput}
        />
        {/* aria-pressed: o leitor de tela diz se o botão está "ligado" (senha à mostra) */}
        <button
          type="button"
          className="campo-senha__olho"
          onClick={() => setVisivel(!visivel)}
          aria-pressed={visivel}
          aria-controls={id}
          title={visivel ? "Esconder senha" : "Mostrar senha"}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
            {/* Com a senha à mostra, o olho aparece riscado */}
            {visivel && <line x1="3" y1="3" x2="21" y2="21" />}
          </svg>
          <span className="sr-only">Mostrar senha</span>
        </button>
      </div>

      {regras && (
        <ul id={idRegras} className="regras-senha">
          {regras.map((regra) => (
            <li key={regra.texto} className={regra.ok ? "regras-senha__ok" : undefined}>
              <span aria-hidden="true">{regra.ok ? "✓" : "○"}</span> {regra.texto}
              <span className="sr-only">{regra.ok ? " (cumprida)" : " (falta)"}</span>
            </li>
          ))}
        </ul>
      )}

      {erro && (
        <p id={idErro} className="campo__erro">
          {erro}
        </p>
      )}
    </div>
  );
};

export default CampoSenha;
