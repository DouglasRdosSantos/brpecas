import { useState } from "react";
import { CATEGORIAS_CUPOM, TIPOS_DESCONTO, validarCupom } from "../utils/cupons";

const VALORES_VAZIOS = {
  codigo: "",
  categoria: "cupom",
  tipo: "percentual",
  valor: "",
  validade: "",
  limite_usos: "",
};

// Formulário de cupom / vale-presente (RF14), usado para criar e para editar.
// Como o FormPeca: só valida e entrega os dados no onSalvar; quem grava é a página.
// errosDoBanco: erros que só o banco descobre (ex.: código repetido).
const FormCupom = ({
  valoresIniciais = {},
  usosAtuais = 0,
  textoBotao,
  onSalvar,
  onCancelar,
  salvando = false,
  errosDoBanco = {},
}) => {
  const [dados, setDados] = useState({ ...VALORES_VAZIOS, ...valoresIniciais });
  const [erros, setErros] = useState({});

  const alterar = (evento) => {
    const { name, value } = evento.target;
    setDados({ ...dados, [name]: name === "codigo" ? value.toUpperCase() : value });
  };

  const enviar = (evento) => {
    evento.preventDefault();
    const novosErros = validarCupom(dados, usosAtuais);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;
    onSalvar(dados);
  };

  // Os erros da tela têm prioridade; depois vêm os do banco
  const todosErros = { ...errosDoBanco, ...erros };

  // Monta as props de acessibilidade de um campo com erro
  const propsDeErro = (campo) => ({
    "aria-invalid": todosErros[campo] ? true : undefined,
    "aria-describedby": todosErros[campo] ? `erro-cupom-${campo}` : undefined,
  });

  // Mensagem de erro de um campo (uma função comum, não um componente:
  // componente criado dentro de outro seria recriado a cada renderização)
  const mostrarErro = (campo) =>
    todosErros[campo] ? (
      <p id={`erro-cupom-${campo}`} className="campo__erro">
        {todosErros[campo]}
      </p>
    ) : null;

  return (
    <form className="form-cupom" onSubmit={enviar} noValidate>
      {todosErros.geral && (
        <p className="campo__erro" role="alert">
          {todosErros.geral}
        </p>
      )}

      <div className="campo">
        <label htmlFor="cupom-codigo">Código *</label>
        <input
          id="cupom-codigo"
          name="codigo"
          value={dados.codigo}
          onChange={alterar}
          placeholder="Ex.: BEMVINDO10"
          autoComplete="off"
          spellCheck="false"
          disabled={usosAtuais > 0} // já usado em pedidos: não pode trocar
          {...propsDeErro("codigo")}
        />
        {usosAtuais > 0 && (
          <p className="campo__dica">Já usado em {usosAtuais} pedido(s): o código não pode mudar.</p>
        )}
        {mostrarErro("codigo")}
      </div>

      <div className="campo">
        <label htmlFor="cupom-categoria">Categoria *</label>
        <select
          id="cupom-categoria"
          name="categoria"
          value={dados.categoria}
          onChange={alterar}
          {...propsDeErro("categoria")}
        >
          {Object.entries(CATEGORIAS_CUPOM).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
        {mostrarErro("categoria")}
      </div>

      <div className="campo">
        <label htmlFor="cupom-tipo">Tipo de desconto *</label>
        <select id="cupom-tipo" name="tipo" value={dados.tipo} onChange={alterar} {...propsDeErro("tipo")}>
          {Object.entries(TIPOS_DESCONTO).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
        {mostrarErro("tipo")}
      </div>

      <div className="campo">
        <label htmlFor="cupom-valor">
          {dados.tipo === "percentual" ? "Desconto em % *" : "Desconto em R$ *"}
        </label>
        <input
          id="cupom-valor"
          name="valor"
          type="number"
          min="0.01"
          max={dados.tipo === "percentual" ? "100" : undefined}
          step={dados.tipo === "percentual" ? "1" : "0.01"}
          inputMode="decimal"
          value={dados.valor}
          onChange={alterar}
          {...propsDeErro("valor")}
        />
        {mostrarErro("valor")}
      </div>

      <div className="campo">
        <label htmlFor="cupom-validade">Válido até *</label>
        <input
          id="cupom-validade"
          name="validade"
          type="date"
          value={dados.validade}
          onChange={alterar}
          {...propsDeErro("validade")}
        />
        {mostrarErro("validade")}
      </div>

      <div className="campo">
        <label htmlFor="cupom-limite">Limite de usos *</label>
        <input
          id="cupom-limite"
          name="limite_usos"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          value={dados.limite_usos}
          onChange={alterar}
          aria-describedby={todosErros.limite_usos ? "erro-cupom-limite_usos" : "cupom-limite-dica"}
          aria-invalid={todosErros.limite_usos ? true : undefined}
        />
        <p id="cupom-limite-dica" className="campo__dica">
          Quantos pedidos podem usar este código. Vale-presente costuma ser 1.
        </p>
        {mostrarErro("limite_usos")}
      </div>

      <div className="form-cupom__botoes">
        <button type="submit" className="botao botao--primario" disabled={salvando}>
          {salvando ? "Salvando..." : textoBotao}
        </button>
        <button type="button" className="botao botao--secundario" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
};

export default FormCupom;
