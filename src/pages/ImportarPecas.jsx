import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import useFetch from "../hooks/useFetch";
import { URL_API, arrumarPeca } from "../services/apiPecas";
import {
  atualizarCatalogoFornecedor,
  importarPecaFornecedor,
  listarPecas,
  primeiroErro,
} from "../database/db";
import { useSessao } from "../context/useSessao";
import { formatarPreco } from "../utils/formatarPreco";

// Mesmo código com espaços ou letras diferentes conta como a mesma peça (igual ao db.js)
const chaveCodigo = (codigo) => String(codigo).trim().toUpperCase();

// RF12: o administrador traz para a loja as peças novas do fornecedor.
// O fornecedor é a API externa (mockapi.io). Ela é lida com o useFetch, o mesmo hook do
// consumoAPI, e cada peça importada é gravada no IndexedDB, que é o banco da loja.
const ImportarPecas = () => (
  <>
    <CabecalhoPagina
      titulo="Importar peças do fornecedor"
      subtitulo="Peças do catálogo do fornecedor que ainda não estão na loja."
    />

    {/* Sem a URL no .env não há o que buscar. Por isso a lista fica num componente
        separado: assim o useFetch só é chamado quando existe uma URL. */}
    {URL_API ? (
      <ListaDoFornecedor />
    ) : (
      <MensagemErro mensagem="A API do fornecedor não está configurada. Coloque VITE_API_PECAS_URL no arquivo .env e reinicie o npm run dev." />
    )}

    <p>
      <Link to="/admin/pecas">Voltar para Gerenciar peças</Link>
    </p>
  </>
);

const ListaDoFornecedor = () => {
  const { usuario } = useSessao();
  // useFetch: { data, loading, error }. Se a internet cair, ele busca de novo quando ela voltar.
  const { data, loading, error } = useFetch(URL_API);

  // Códigos das peças que já estão na loja (para saber quais faltam)
  const [codigosDaLoja, setCodigosDaLoja] = useState(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [importandoId, setImportandoId] = useState(null); // trava o botão (evita clique duplo)
  const [atualizando, setAtualizando] = useState(false); // idem, no "Atualizar catálogo"

  useEffect(() => {
    listarPecas()
      .then((pecas) => setCodigosDaLoja(new Set(pecas.map((peca) => chaveCodigo(peca.codigo)))))
      .catch((erro) => {
        console.error(erro);
        setErro("Não foi possível ler as peças da loja.");
      });
  }, []);

  if (loading || (codigosDaLoja === null && !erro)) return <Carregando />;
  if (error || !Array.isArray(data)) {
    return <MensagemErro mensagem="Não foi possível falar com a API do fornecedor. Tente de novo mais tarde." />;
  }

  // A API devolve os campos do jeito dela: arrumarPeca deixa no formato do banco
  const catalogo = data.map(arrumarPeca);
  const novas = catalogo.filter((peca) => !codigosDaLoja?.has(chaveCodigo(peca.codigo)));
  const jaNaLoja = catalogo.length - novas.length;

  // Traz do fornecedor o catálogo (nome, descrição, foto, marca, compatibilidades) das peças
  // que a loja JÁ tem. Preço, estoque e situação continuam os da loja.
  const atualizarCatalogo = async () => {
    setAtualizando(true);
    setErro("");
    setAviso("");
    try {
      const resultado = await atualizarCatalogoFornecedor(usuario.id, catalogo);
      if (!resultado.ok) {
        setErro(primeiroErro(resultado));
        return;
      }
      const { atualizadas, iguais } = resultado;
      setAviso(
        atualizadas === 0
          ? "O catálogo já estava em dia: nenhuma peça mudou."
          : `Catálogo atualizado: ${atualizadas === 1 ? "1 peça mudou" : `${atualizadas} peças mudaram`}` +
              ` e ${iguais === 1 ? "1 já estava em dia" : `${iguais} já estavam em dia`}.`
      );
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível atualizar o catálogo.");
    } finally {
      setAtualizando(false);
    }
  };

  const importar = async (peca) => {
    setImportandoId(peca.id);
    setErro("");
    setAviso("");
    try {
      const resultado = await importarPecaFornecedor(usuario.id, peca, catalogo);
      if (!resultado.ok) {
        setErro(`${peca.nome}: ${primeiroErro(resultado)}`);
        return;
      }
      // A peça entrou: o código dela passa a ser da loja e ela sai da lista
      setCodigosDaLoja(new Set([...codigosDaLoja, chaveCodigo(peca.codigo)]));
      setAviso(`${peca.nome} foi importada e já está à venda (ID ${resultado.id} na loja).`);
    } catch (erro) {
      console.error(erro);
      setErro(`Não foi possível importar ${peca.nome}.`);
    } finally {
      setImportandoId(null);
    }
  };

  return (
    <>
      {erro && <MensagemErro mensagem={erro} />}
      {/* role="status": o leitor de tela lê o aviso quando ele muda */}
      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      {jaNaLoja > 0 && (
        <section aria-labelledby="titulo-atualizar-catalogo">
          <h2 id="titulo-atualizar-catalogo">Atualizar o catálogo</h2>
          <p>
            Copia do fornecedor o nome, a descrição, a foto, a marca e as compatibilidades das{" "}
            {jaNaLoja === 1 ? "1 peça" : `${jaNaLoja} peças`} que a loja já tem. Preço, estoque e
            situação (ativa ou inativa) continuam os da loja.
          </p>
          <p>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={atualizarCatalogo}
              disabled={atualizando || importandoId !== null}
            >
              {atualizando ? "Atualizando..." : "Atualizar catálogo"}
            </button>
          </p>
        </section>
      )}

      <h2>Peças novas</h2>
      {novas.length === 0 ? (
        <p className="grade-vazia">
          Todas as {catalogo.length} peças do fornecedor já estão na loja.
        </p>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela">
            <caption>
              {novas.length === 1 ? "1 peça nova" : `${novas.length} peças novas`} de{" "}
              {catalogo.length} no fornecedor
            </caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Peça</th>
                <th scope="col">Categoria</th>
                <th scope="col">Preço</th>
                <th scope="col">Estoque</th>
                <th scope="col">Ação</th>
              </tr>
            </thead>
            <tbody>
              {novas.map((peca) => (
                <tr key={peca.id}>
                  <td>{peca.codigo}</td>
                  <td>
                    {peca.nome}
                    <span className="gerenciar__marca">{peca.marca}</span>
                  </td>
                  <td>{peca.categoria}</td>
                  <td>{formatarPreco(peca.preco)}</td>
                  <td>{peca.estoque}</td>
                  <td>
                    <button
                      type="button"
                      className="botao botao--destaque"
                      onClick={() => importar(peca)}
                      disabled={importandoId !== null || atualizando}
                    >
                      Importar<span className="sr-only"> {peca.nome}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

export default ImportarPecas;
