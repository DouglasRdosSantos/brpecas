import { useState } from "react";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoBusca from "../components/CampoBusca";
import Filtros from "../components/Filtros";
import GradePecas from "../components/GradePecas";
import pecasExemplo, { categorias } from "../data/pecasExemplo";

// PÁGINA TEMPORÁRIA: usa os dados de exemplo. Na próxima etapa,
// a lista virá do IndexedDB (db.js) e o Excluir vai apagar de verdade.

// Lista de marcas sem repetir: o Set guarda cada valor uma vez só.
const marcas = [...new Set(pecasExemplo.map((peca) => peca.marca))].sort();

const Home = () => {
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({
    categoria: "",
    marca: "",
    precoMin: "",
    precoMax: "",
  });

  // Filtra localmente: a peça só aparece se passar em TODAS as condições.
  // Um filtro vazio ("") quer dizer "não filtrar por isso".
  const pecasFiltradas = pecasExemplo.filter((peca) => {
    const nomeOk = peca.nome.toLowerCase().includes(busca.toLowerCase());
    const categoriaOk = filtros.categoria === "" || peca.categoria === filtros.categoria;
    const marcaOk = filtros.marca === "" || peca.marca === filtros.marca;
    const minimoOk = filtros.precoMin === "" || peca.preco >= Number(filtros.precoMin);
    const maximoOk = filtros.precoMax === "" || peca.preco <= Number(filtros.precoMax);

    return nomeOk && categoriaOk && marcaOk && minimoOk && maximoOk;
  });

  // Temporário: só mostra no console qual peça seria excluída
  const excluirPeca = (id) => {
    console.log("Excluir peça com id:", id);
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Catálogo de peças"
        subtitulo="A peça certa para o seu veículo, já na primeira compra."
      />

      <div className="catalogo">
        <div className="catalogo__barra">
          <CampoBusca onBuscar={setBusca} />
          <Filtros opcoes={{ categorias, marcas }} onChange={setFiltros} />
        </div>

        <GradePecas pecas={pecasFiltradas} onExcluir={excluirPeca} />
      </div>
    </>
  );
};

export default Home;
