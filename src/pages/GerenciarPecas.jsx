import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { atualizarEstoque, listarPecas, mudarSituacaoPeca, primeiroErro } from "../database/db";
import { useSessao } from "../context/useSessao";
import { formatarPreco } from "../utils/formatarPreco";
import { pontuarBusca } from "../utils/filtrarPecas";
import { estaAtiva } from "../utils/regrasCarrinho";

// RF12: lista de peças do painel do administrador.
// Aqui ele busca peças, inativa ou reativa e atualiza o estoque.
// Cadastrar e editar continuam nas páginas que já existiam (CreatePeca e EditPeca).

const SITUACOES = {
  todas: "Todas",
  ativas: "Só ativas",
  inativas: "Só inativas",
};

const GerenciarPecas = () => {
  const { usuario } = useSessao();
  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState(""); // mensagem de sucesso
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState("todas");

  // Estoque que o admin está digitando em cada linha: { idDaPeca: "texto" }.
  // Fica separado da lista de peças para só gravar quando ele clicar em Salvar.
  const [estoquesDigitados, setEstoquesDigitados] = useState({});

  // Id da peça que está sendo gravada: trava os botões daquela linha (evita clique duplo)
  const [gravandoId, setGravandoId] = useState(null);

  useEffect(() => {
    const carregar = async () => {
      try {
        setPecas(await listarPecas()); // aqui vêm TODAS, inclusive as inativas
      } catch (erro) {
        console.error(erro);
        setErro("Não foi possível carregar as peças.");
      } finally {
        setCarregando(false);
      }
    };
    carregar();
  }, []);

  // Troca uma peça da lista pela versão nova, sem buscar tudo no banco de novo
  const trocarNaLista = (id, mudancas) => {
    setPecas((lista) => lista.map((peca) => (peca.id === id ? { ...peca, ...mudancas } : peca)));
  };

  // ---------- Inativar / reativar ----------

  const alternarSituacao = async (peca) => {
    const ativar = !estaAtiva(peca);

    // Inativar pede confirmação; reativar não (não tem risco)
    if (
      !ativar &&
      !window.confirm(
        `Inativar "${peca.nome}"? Ela sai da loja, mas continua cadastrada e pode ser reativada.`
      )
    ) {
      return;
    }

    setGravandoId(peca.id);
    setErro("");
    setAviso("");
    try {
      const resultado = await mudarSituacaoPeca(usuario.id, peca.id, ativar);
      if (!resultado.ok) {
        setErro(`${peca.nome}: ${primeiroErro(resultado)}`);
        return;
      }
      trocarNaLista(peca.id, { ativo: ativar });
      setAviso(`${peca.nome} foi ${ativar ? "reativada e voltou à loja" : "inativada"}.`);
    } catch (erro) {
      console.error(erro);
      setErro(`Não foi possível ${ativar ? "reativar" : "inativar"} ${peca.nome}.`);
    } finally {
      setGravandoId(null);
    }
  };

  // ---------- Estoque ----------

  // O valor do campo: o que o admin digitou ou, se ele não mexeu, o estoque do banco
  const estoqueNoCampo = (peca) => estoquesDigitados[peca.id] ?? String(peca.estoque);

  const digitarEstoque = (id, valor) => {
    setEstoquesDigitados({ ...estoquesDigitados, [id]: valor });
  };

  const salvarEstoque = async (evento, peca) => {
    evento.preventDefault(); // é um <form>: sem isso a página recarregaria

    const texto = estoqueNoCampo(peca);
    const novoEstoque = Number(texto);
    // Mesma regra do FormPeca: inteiro, zero ou mais
    if (texto.trim() === "" || !Number.isInteger(novoEstoque) || novoEstoque < 0) {
      setAviso("");
      setErro(`Estoque de ${peca.nome}: informe um número inteiro igual ou maior que zero.`);
      return;
    }

    setGravandoId(peca.id);
    setErro("");
    setAviso("");
    try {
      const resultado = await atualizarEstoque(usuario.id, peca.id, novoEstoque);
      if (!resultado.ok) {
        setErro(`Estoque de ${peca.nome}: ${primeiroErro(resultado)}`);
        return;
      }
      trocarNaLista(peca.id, { estoque: novoEstoque });
      // Tira o texto digitado: o campo volta a mostrar o valor salvo no banco
      const outros = { ...estoquesDigitados };
      delete outros[peca.id];
      setEstoquesDigitados(outros);
      setAviso(`Estoque de ${peca.nome} atualizado para ${novoEstoque}.`);
    } catch (erro) {
      console.error(erro);
      setErro(`Não foi possível salvar o estoque de ${peca.nome}.`);
    } finally {
      setGravandoId(null);
    }
  };

  // ---------- Lista filtrada ----------

  // pontuarBusca é a mesma função da busca da loja (procura no nome, código, marca...)
  const visiveis = pecas
    .filter((peca) => pontuarBusca(peca, busca) > 0)
    .filter((peca) => {
      if (situacao === "ativas") return estaAtiva(peca);
      if (situacao === "inativas") return !estaAtiva(peca);
      return true;
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const totalInativas = pecas.filter((peca) => !estaAtiva(peca)).length;

  if (carregando) return <Carregando />;

  return (
    <>
      <CabecalhoPagina
        titulo="Gerenciar peças"
        subtitulo={`${pecas.length} peças cadastradas: ${pecas.length - totalInativas} ativas e ${totalInativas} inativas.`}
      />

      <div className="gerenciar__barra">
        <div className="campo gerenciar__busca">
          <label htmlFor="gerenciar-busca">Buscar por nome, código ou marca</label>
          <input
            id="gerenciar-busca"
            type="search"
            placeholder="Ex.: farol ou FRL-3001"
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="gerenciar-situacao">Situação</label>
          <select
            id="gerenciar-situacao"
            value={situacao}
            onChange={(evento) => setSituacao(evento.target.value)}
          >
            {Object.entries(SITUACOES).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
          </select>
        </div>

        <Link to="/pecas/nova" className="botao botao--destaque">
          Cadastrar peça
        </Link>
        <Link to="/admin/importar" className="botao botao--secundario">
          Importar do fornecedor
        </Link>
      </div>

      {erro && <MensagemErro mensagem={erro} />}
      {/* role="status": o leitor de tela lê o aviso quando ele muda.
          O <p> fica sempre na tela (mesmo vazio) para o aviso ser anunciado. */}
      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      {visiveis.length === 0 ? (
        <p className="grade-vazia">Nenhuma peça encontrada.</p>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela gerenciar__tabela">
            <caption>
              {visiveis.length === 1 ? "1 peça" : `${visiveis.length} peças`} na lista
            </caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Peça</th>
                <th scope="col">Categoria</th>
                <th scope="col">Preço</th>
                <th scope="col">Estoque</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {visiveis.map((peca) => {
                const ativa = estaAtiva(peca);
                const gravando = gravandoId === peca.id;
                const estoqueMudou = estoqueNoCampo(peca) !== String(peca.estoque);

                return (
                  <tr key={peca.id} className={ativa ? undefined : "gerenciar__linha--inativa"}>
                    <td>{peca.codigo}</td>
                    <td>
                      <Link to={`/pecas/${peca.id}`}>{peca.nome}</Link>
                      <span className="gerenciar__marca">{peca.marca}</span>
                    </td>
                    <td>{peca.categoria}</td>
                    <td>{formatarPreco(peca.preco)}</td>
                    <td>
                      <form className="gerenciar__estoque" onSubmit={(e) => salvarEstoque(e, peca)}>
                        <label htmlFor={`estoque-${peca.id}`} className="sr-only">
                          Estoque de {peca.nome}
                        </label>
                        <input
                          id={`estoque-${peca.id}`}
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={estoqueNoCampo(peca)}
                          onChange={(evento) => digitarEstoque(peca.id, evento.target.value)}
                        />
                        {/* Só dá para salvar se o número mudou */}
                        <button
                          type="submit"
                          className="botao botao--primario"
                          disabled={!estoqueMudou || gravando}
                        >
                          Salvar<span className="sr-only"> estoque de {peca.nome}</span>
                        </button>
                      </form>
                    </td>
                    <td>
                      <span className={`selo ${ativa ? "selo--sucesso" : "selo--inativa"}`}>
                        {ativa ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td>
                      <div className="gerenciar__acoes">
                        <Link to={`/pecas/${peca.id}/editar`} className="botao botao--secundario">
                          Editar<span className="sr-only"> {peca.nome}</span>
                        </Link>
                        <button
                          type="button"
                          className={`botao ${ativa ? "botao--perigo" : "botao--secundario"}`}
                          onClick={() => alternarSituacao(peca)}
                          disabled={gravando}
                        >
                          {ativa ? "Inativar" : "Reativar"}
                          <span className="sr-only"> {peca.nome}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p>
        <Link to="/admin">Voltar ao painel</Link>
      </p>
    </>
  );
};

export default GerenciarPecas;
