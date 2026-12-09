import { useRef } from "react";
import { Link, useSearchParams } from "react-router";
import Filtros from "../componentes/Filtros";
import GradePecas from "../componentes/GradePecas";
import Paginacao from "../componentes/Paginacao";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import NotificacaoCarrinho from "../componentes/NotificacaoCarrinho";
import { categorias } from "../dados/categorias";
import usePecasAtivas from "../hooks/usePecasAtivas";
import { useAdicionarAoCarrinho } from "../context/useAdicionarAoCarrinho";
import { useSessao } from "../context/useSessao";
import {
  ORDENACOES,
  contarPor,
  filtrarPecas,
  listarMarcas,
  listarModelos,
  listarMontadoras,
  ordenarPecas,
  separarLista,
} from "../utils/filtrarPecas";

const POR_PAGINA = 8;

// Nomes dos filtros. Cada um vira um pedaço do endereço: /catalogo?montadora=Fiat&ano=2018
const CHAVES_FILTRO = ["montadora", "modelo", "ano", "categoria", "marca", "precoMin", "precoMax"];

// Título da página, montado com o que o cliente escolheu.
// Ex.: "Freios para Volkswagen Gol 2012" (como no protótipo) ou "Resultados para "farol"".
const montarTitulo = (busca, filtros) => {
  const categoriasMarcadas = separarLista(filtros.categoria);
  const veiculo = [filtros.montadora, filtros.modelo, filtros.ano].filter(Boolean).join(" ");
  const assunto = categoriasMarcadas.length === 1 ? categoriasMarcadas[0] : "Peças";

  if (busca) return `Resultados para "${busca}"${veiculo ? ` em ${veiculo}` : ""}`;
  if (veiculo) return `${assunto} para ${veiculo}`;
  return categoriasMarcadas.length === 1 ? categoriasMarcadas[0] : "Todas as peças";
};

// RF05: catálogo com busca, filtros, ordenação e paginação (Tela 1 do protótipo).
// A busca fica no cabeçalho (Menu); aqui o texto buscado chega pelo endereço (?q=).
const Catalogo = () => {
  const { ehAdmin } = useSessao();
  const { adicionarPeca, notificacao, adicionarOposta, recusarOposta, fecharNotificacao } =
    useAdicionarAoCarrinho();

  // As peças à venda vêm do IndexedDB (hooks/usePecasAtivas.js)
  const { pecas, carregando, erro } = usePecasAtivas();

  // Busca, filtros, ordem e página ficam no endereço (a parte depois do "?").
  // Assim, ao abrir uma peça e voltar, o catálogo continua como estava.
  const [params, setParams] = useSearchParams();
  const busca = params.get("q") ?? "";
  const ordem = params.get("ordem") ?? "relevancia";
  const filtros = Object.fromEntries(CHAVES_FILTRO.map((chave) => [chave, params.get(chave) ?? ""]));

  // Texto "12 peças encontradas": recebe o foco quando a página muda
  const contagemRef = useRef(null);

  // Troca valores do endereço. Valor vazio apaga a chave (o endereço fica mais limpo).
  // substituir: true troca o endereço sem criar uma entrada nova no histórico,
  // senão cada letra digitada num filtro viraria um clique a mais no "Voltar".
  const mudarParams = (mudancas, { substituir = true } = {}) => {
    const novos = new URLSearchParams(params);
    Object.entries(mudancas).forEach(([chave, valor]) => {
      if (valor === "" || valor === null) novos.delete(chave);
      else novos.set(chave, valor);
    });
    setParams(novos, { replace: substituir });
  };

  // Qualquer mudança de busca, filtro ou ordem volta para a página 1
  const mudarFiltro = (nome, valor) => {
    const mudancas = { [nome]: valor, pagina: null };
    // Trocou a montadora? O modelo escolhido pode não ser dela, então limpamos
    if (nome === "montadora") mudancas.modelo = "";
    mudarParams(mudancas);
  };

  const limparFiltros = () => {
    const mudancas = { pagina: null };
    CHAVES_FILTRO.forEach((chave) => (mudancas[chave] = ""));
    mudarParams(mudancas);
  };

  const limparBusca = () => mudarParams({ q: "", pagina: null });

  const mudarOrdem = (evento) => {
    const valor = evento.target.value;
    mudarParams({ ordem: valor === "relevancia" ? "" : valor, pagina: null });
  };

  // ---------- Resultado: filtra, ordena e corta a página ----------
  const resultado = ordenarPecas(filtrarPecas(pecas, busca, filtros), ordem);
  const totalPaginas = Math.max(1, Math.ceil(resultado.length / POR_PAGINA));
  // Math.min/max: se o endereço pedir uma página que não existe (ex.: ?pagina=99), corrige
  const paginaAtual = Math.min(Math.max(1, Number(params.get("pagina")) || 1), totalPaginas);
  const inicio = (paginaAtual - 1) * POR_PAGINA;
  const pecasDaPagina = resultado.slice(inicio, inicio + POR_PAGINA);

  const mudarPagina = (numero) => {
    // Página nova CRIA entrada no histórico: o "Voltar" do navegador volta uma página
    mudarParams({ pagina: numero === 1 ? "" : String(numero) }, { substituir: false });
    // Leva o foco (e a rolagem) para o topo da lista
    contagemRef.current?.focus();
  };

  // Filtrou pelo veículo? Então as peças da lista são "compatíveis" (selo verde nos cartões)
  const filtrouVeiculo = Boolean(filtros.montadora || filtros.modelo || filtros.ano);

  // "24 peças compatíveis · mostrando 1–8 · página 1 de 3"
  let textoContagem = "";
  if (resultado.length > 0) {
    const umaPeca = resultado.length === 1;
    const palavra = filtrouVeiculo
      ? umaPeca ? "compatível" : "compatíveis"
      : umaPeca ? "encontrada" : "encontradas";
    textoContagem = `${resultado.length} ${umaPeca ? "peça" : "peças"} ${palavra}`;
    textoContagem += ` · mostrando ${inicio + 1}–${inicio + pecasDaPagina.length}`;
    if (totalPaginas > 1) {
      textoContagem += ` · página ${paginaAtual} de ${totalPaginas}`;
    }
  }

  const titulo = montarTitulo(busca, filtros);

  // ---------- Ações dos cartões ----------

  // Procura a peça do lado oposto (RN-05) na lista que já veio do banco
  const adicionarDoCatalogo = (peca) => {
    const pecaOposta = pecas.find((item) => item.id === peca.par_lado_id) ?? null;
    adicionarPeca(peca, pecaOposta);
  };

  return (
    <>
      {erro && <MensagemErro mensagem={erro} />}

      {carregando ? (
        <Carregando />
      ) : (
        <div className="catalogo">
          <Filtros
            valores={filtros}
            opcoes={{
              categorias,
              marcas: listarMarcas(pecas),
              montadoras: listarMontadoras(pecas),
              modelos: listarModelos(pecas, filtros.montadora),
            }}
            contagens={{
              marca: contarPor(pecas, busca, filtros, "marca"),
              categoria: contarPor(pecas, busca, filtros, "categoria"),
            }}
            onChange={mudarFiltro}
            onLimpar={limparFiltros}
          />

          <section className="catalogo__resultado" aria-labelledby="titulo-catalogo">
            {/* Trilha de navegação ("breadcrumb"): mostra onde o cliente está */}
            <nav aria-label="Você está em" className="trilha">
              <ol>
                <li>
                  <Link to="/">Início</Link>
                </li>
                <li>
                  <Link to="/catalogo">Catálogo</Link>
                </li>
                <li aria-current="page">{titulo}</li>
              </ol>
            </nav>

            <div className="catalogo__topo">
              <div>
                <h1 id="titulo-catalogo">{titulo}</h1>
                {/* tabIndex={-1}: deixa receber foco pelo código, sem entrar na ordem do Tab */}
                <p className="catalogo__contagem" ref={contagemRef} tabIndex={-1} role="status">
                  {textoContagem}
                </p>
                {busca && (
                  <button type="button" className="botao-link" onClick={limparBusca}>
                    Limpar a busca "{busca}"
                  </button>
                )}
              </div>

              <div className="catalogo__ordem">
                <label htmlFor="ordenar">Ordenar:</label>
                <select id="ordenar" value={ordem} onChange={mudarOrdem}>
                  {Object.entries(ORDENACOES).map(([valor, texto]) => (
                    <option key={valor} value={valor}>
                      {texto}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <GradePecas
              pecas={pecasDaPagina}
              onAdicionar={adicionarDoCatalogo}
              // O botão Editar só aparece para o administrador
              editavel={ehAdmin}
              compativel={filtrouVeiculo}
            />

            <Paginacao
              paginaAtual={paginaAtual}
              totalPaginas={totalPaginas}
              onMudar={mudarPagina}
            />
          </section>
        </div>
      )}

      <NotificacaoCarrinho
        notificacao={notificacao}
        onAdicionarOposta={adicionarOposta}
        onRecusarOposta={recusarOposta}
        onFechar={fecharNotificacao}
      />
    </>
  );
};

export default Catalogo;
