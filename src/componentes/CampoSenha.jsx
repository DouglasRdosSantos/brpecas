import { useState } from "react";
import Icone from "./Icone";

// Campo de senha com o botão de "olho" para mostrar ou esconder (RF02, RF03).
// A senha começa escondida. "regras" é opcional: a lista do regrasSenha(),
// mostrada embaixo do campo e marcada conforme a pessoa digita.
// icone (opcional): ícone dentro do campo, à esquerda (o cadeado do protótipo).
// aoLadoDoRotulo (opcional): algo ao lado do rótulo, como o link "Esqueci minha senha".
const CampoSenha = ({ id, rotulo, erro, regras, icone, aoLadoDoRotulo, ...propsDoInput }) => {
  const [visivel, setVisivel] = useState(false);

  const idRegras = regras ? `${id}-regras` : null;
  const idErro = erro ? `${id}-erro` : null;
  const descricao = [idRegras, idErro].filter(Boolean).join(" ") || undefined;

  return (
    <div className="campo">
      <div className="campo__rotulo-linha">
        <label htmlFor={id}>{rotulo}</label>
        {aoLadoDoRotulo}
      </div>

      <div className={icone ? "campo-senha campo__caixa--icone" : "campo-senha"}>
        {icone && <Icone nome={icone} tamanho={20} className="campo__icone" />}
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
          {/* Com a senha à mostra, o olho aparece riscado */}
          <Icone nome={visivel ? "olhoFechado" : "olho"} tamanho={20} />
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
