import { useEffect, useState } from "react";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoBusca from "../components/CampoBusca";
import Filtros from "../components/Filtros";
import GradePecas from "../components/GradePecas";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import { categorias } from "../data/pecasExemplo";
import { listarPecas, excluirPeca } from "../database/db";

const Home = () => {
  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState({
    categoria: "",
    marca: "",
    precoMin: "",
    precoMax: "",
  });

  // Busca as peças no IndexedDB quando a página abre
  useEffect(() => {
    const carregar = async () => {
      try {
        const dados = await listarPecas();
        setPecas(dados);
      } catch (erro) {
        console.error(erro);
        setErro("Não foi possível carregar as peças.");
      } finally {
        // "finally" roda sempre, com ou sem erro
        setCarregando(false);
      }
    };
    carregar();
  }, []);

  // Lista de marcas sem repetir: o Set guarda cada valor uma vez só.
  // Ela é montada a partir das peças do banco, então uma marca nova já aparece no filtro.
  const marcas = [...new Set(pecas.map((peca) => peca.marca))].sort();

  // Filtra localmente: a peça só aparece se passar em TODAS as condições.
  // Um filtro vazio ("") quer dizer "não filtrar por isso".
  const pecasFiltradas = pecas.filter((peca) => {
    const nomeOk = peca.nome.toLowerCase().includes(busca.toLowerCase());
    const categoriaOk = filtros.categoria === "" || peca.categoria === filtros.categoria;
    const marcaOk = filtros.marca === "" || peca.marca === filtros.marca;
    const minimoOk = filtros.precoMin === "" || peca.preco >= Number(filtros.precoMin);
    const maximoOk = filtros.precoMax === "" || peca.preco <= Number(filtros.precoMax);

    return nomeOk && categoriaOk && marcaOk && minimoOk && maximoOk;
  });

  const removerPeca = async (id) => {
    const peca = pecas.find((item) => item.id === id);
    if (!confirm(`Deseja excluir a peça "${peca.nome}"?`)) return;

    try {
      await excluirPeca(id);
      // Tira a peça da tela sem precisar buscar a lista inteira de novo
      setPecas(pecas.filter((item) => item.id !== id));
      setErro("");
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível excluir a peça.");
    }
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Catálogo de peças"
        subtitulo="A peça certa para o seu veículo, já na primeira compra."
      />

      {erro && <MensagemErro mensagem={erro} />}

      {carregando ? (
        <Carregando />
      ) : (
        <div className="catalogo">
          <div className="catalogo__barra">
            <CampoBusca onBuscar={setBusca} />
            <Filtros opcoes={{ categorias, marcas }} onChange={setFiltros} />
          </div>

          <GradePecas pecas={pecasFiltradas} onExcluir={removerPeca} />
        </div>
      )}
    </>
  );
};

export default Home;
