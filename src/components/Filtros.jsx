import { useRef } from "react";

// Filtros do catálogo. É um componente "controlado": os valores vêm da página
// (prop "valores") e cada mudança é avisada pelo onChange(nome, valor).
// Assim a página consegue limpar os filtros e guardá-los no endereço (URL).
const Filtros = ({ valores, opcoes, onChange, onLimpar }) => {
  const montadoraRef = useRef(null);

  const alterarCampo = (evento) => {
    onChange(evento.target.name, evento.target.value);
  };

  // O botão Limpar some depois do clique. Para quem usa teclado não ficar
  // "perdido" na página, levamos o foco para o primeiro filtro.
  const limpar = () => {
    onLimpar();
    montadoraRef.current.focus();
  };

  // Só mostra o botão Limpar se algum filtro estiver preenchido
  const temFiltro = Object.values(valores).some((valor) => valor !== "");
  const anoAtual = new Date().getFullYear();

  return (
    <div className="filtros-grupo">
      {/* Filtro por veículo: o diferencial da loja (a peça certa para o seu carro) */}
      <fieldset className="filtros">
        <legend>Seu veículo</legend>

        <div className="campo">
          <label htmlFor="filtro-montadora">Montadora</label>
          <select
            id="filtro-montadora"
            name="montadora"
            ref={montadoraRef}
            value={valores.montadora}
            onChange={alterarCampo}
          >
            <option value="">Todas</option>
            {opcoes.montadoras.map((montadora) => (
              <option key={montadora} value={montadora}>
                {montadora}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="filtro-modelo">Modelo</label>
          {/* A lista de modelos muda conforme a montadora escolhida */}
          <select id="filtro-modelo" name="modelo" value={valores.modelo} onChange={alterarCampo}>
            <option value="">Todos</option>
            {opcoes.modelos.map((modelo) => (
              <option key={modelo} value={modelo}>
                {modelo}
              </option>
            ))}
          </select>
        </div>

        <div className="campo">
          <label htmlFor="filtro-ano">Ano</label>
          <input
            id="filtro-ano"
            name="ano"
            type="number"
            min="1950"
            max={anoAtual + 1}
            step="1"
            inputMode="numeric"
            placeholder={`Ex.: ${anoAtual - 5}`}
            value={valores.ano}
            onChange={alterarCampo}
          />
        </div>
      </fieldset>

      <fieldset className="filtros">
        <legend>Filtrar peças</legend>

        <div className="campo">
          <label htmlFor="filtro-categoria">Categoria</label>
          <select
            id="filtro-categoria"
            name="categoria"
            value={valores.categoria}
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
          <select id="filtro-marca" name="marca" value={valores.marca} onChange={alterarCampo}>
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
            value={valores.precoMin}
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
            value={valores.precoMax}
            onChange={alterarCampo}
          />
        </div>
      </fieldset>

      {temFiltro && (
        <button type="button" className="botao botao--secundario filtros__limpar" onClick={limpar}>
          Limpar filtros
        </button>
      )}
    </div>
  );
};

export default Filtros;
