import { useRef } from "react";
import Icone from "./Icone";
import { separarLista } from "../utils/filtrarPecas";

// Filtros do catálogo (RF05), no cartão lateral do protótipo (Tela 1).
// É um componente "controlado": os valores vêm da página (prop "valores")
// e cada mudança é avisada pelo onChange(nome, valor).
// Assim a página consegue limpar os filtros e guardá-los no endereço (URL).
// contagens: { marca: { Bosch: 3 }, categoria: { Freios: 5 } } (o número ao lado de cada opção)
const Filtros = ({ valores, opcoes, contagens, onChange, onLimpar }) => {
  const montadoraRef = useRef(null);

  const alterarCampo = (evento) => {
    onChange(evento.target.name, evento.target.value);
  };

  // Caixa de marcar: liga ou desliga a opção na lista "Bosch,Cobreq"
  const alternar = (nome, opcao) => {
    const lista = separarLista(valores[nome]);
    const nova = lista.includes(opcao) ? lista.filter((item) => item !== opcao) : [...lista, opcao];
    onChange(nome, nova.join(","));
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

  // Grupo de caixas de marcar (Marca e Categoria usam o mesmo desenho)
  const grupoMarcar = (nome, titulo, lista) => (
    <fieldset className="filtros__grupo">
      <legend className="filtros__titulo">{titulo}</legend>
      {lista.length === 0 && <p className="filtros__vazio">Nenhuma opção</p>}
      {lista.map((opcao) => {
        const id = `filtro-${nome}-${opcao}`;
        return (
          <div className="filtros__opcao" key={opcao}>
            <input
              type="checkbox"
              id={id}
              checked={separarLista(valores[nome]).includes(opcao)}
              onChange={() => alternar(nome, opcao)}
            />
            <label htmlFor={id}>{opcao}</label>
            <span className="filtros__conta">
              {contagens?.[nome]?.[opcao] ?? 0}
              <span className="sr-only"> peças</span>
            </span>
          </div>
        );
      })}
    </fieldset>
  );

  return (
    <aside className="filtros" aria-labelledby="titulo-filtros">
      <div className="filtros__topo">
        <h2 id="titulo-filtros">Filtros</h2>
        {temFiltro && (
          <button type="button" className="botao-link" onClick={limpar}>
            Limpar
          </button>
        )}
      </div>

      {/* Filtro por veículo: o diferencial da loja (a peça certa para o seu carro) */}
      <fieldset className="filtros__veiculo">
        <legend className="filtros__veiculo-titulo">
          <Icone nome="carro" tamanho={18} /> Seu veículo
        </legend>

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

      {grupoMarcar("marca", "Marca", opcoes.marcas)}
      {grupoMarcar("categoria", "Categoria", opcoes.categorias)}

      <fieldset className="filtros__grupo">
        <legend className="filtros__titulo">Preço (R$)</legend>
        <div className="filtros__preco">
          <div className="campo">
            <label htmlFor="filtro-preco-min">Mínimo</label>
            <input
              id="filtro-preco-min"
              name="precoMin"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={valores.precoMin}
              onChange={alterarCampo}
            />
          </div>
          <span aria-hidden="true" className="filtros__ate">
            –
          </span>
          <div className="campo">
            <label htmlFor="filtro-preco-max">Máximo</label>
            <input
              id="filtro-preco-max"
              name="precoMax"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Sem limite"
              value={valores.precoMax}
              onChange={alterarCampo}
            />
          </div>
        </div>
      </fieldset>
    </aside>
  );
};

export default Filtros;
