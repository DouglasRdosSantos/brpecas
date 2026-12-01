import { useState } from "react";

// Filtros do catálogo. Recebe as opções dos selects por props
// (opcoes.categorias e opcoes.marcas) e avisa a página pelo onChange.
const Filtros = ({ opcoes, onChange }) => {
  const [filtros, setFiltros] = useState({
    categoria: "",
    marca: "",
    precoMin: "",
    precoMax: "",
  });

  // Uma função só para todos os campos: o "name" do campo diz qual chave alterar.
  const alterarCampo = (evento) => {
    const { name, value } = evento.target;
    const novosFiltros = { ...filtros, [name]: value };

    setFiltros(novosFiltros);
    // Mandamos "novosFiltros" e não "filtros", porque o setFiltros
    // só atualiza a variável "filtros" na próxima renderização.
    onChange(novosFiltros);
  };

  return (
    <fieldset className="filtros">
      <legend>Filtrar peças</legend>

      <div className="campo">
        <label htmlFor="filtro-categoria">Categoria</label>
        <select
          id="filtro-categoria"
          name="categoria"
          value={filtros.categoria}
          onChange={alterarCampo}
        >
          <option value="">Todas</option>
          {opcoes.categorias.map((categoria) => (
            <option key={categoria} value={categoria}>
              {categoria}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label htmlFor="filtro-marca">Marca</label>
        <select id="filtro-marca" name="marca" value={filtros.marca} onChange={alterarCampo}>
          <option value="">Todas</option>
          {opcoes.marcas.map((marca) => (
            <option key={marca} value={marca}>
              {marca}
            </option>
          ))}
        </select>
      </div>

      <div className="campo">
        <label htmlFor="filtro-preco-min">Preço mínimo (R$)</label>
        <input
          id="filtro-preco-min"
          name="precoMin"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={filtros.precoMin}
          onChange={alterarCampo}
        />
      </div>

      <div className="campo">
        <label htmlFor="filtro-preco-max">Preço máximo (R$)</label>
        <input
          id="filtro-preco-max"
          name="precoMax"
          type="number"
          min="0"
          step="0.01"
          inputMode="decimal"
          value={filtros.precoMax}
          onChange={alterarCampo}
        />
      </div>
    </fieldset>
  );
};

export default Filtros;
