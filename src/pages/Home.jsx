import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import CampoBusca from "../components/CampoBusca";
import Carrossel from "../components/Carrossel";
import banners from "../data/banners";
import Filtros from "../components/Filtros";
import GradePecas from "../components/GradePecas";
import Paginacao from "../components/Paginacao";
import Carregando from "../components/Carregando";
import MensagemErro from "../components/MensagemErro";
import NotificacaoCarrinho from "../components/NotificacaoCarrinho";
import { categorias } from "../data/pecasExemplo";
import { listarPecas } from "../database/db";
import { estaAtiva } from "../utils/regrasCarrinho";
import { useAdicionarAoCarrinho } from "../context/useAdicionarAoCarrinho";
import { useSessao } from "../context/useSessao";
import {
  ORDENACOES,
  filtrarPecas,
  listarMarcas,
  listarModelos,
  listarMontadoras,
  ordenarPecas,
  pontuarBusca,
} from "../utils/filtrarPecas";

const MAX_SUGESTOES = 6;

const POR_PAGINA = 8;

// Nomes dos filtros. Cada um vira um pedaço do endereço: /?montadora=Fiat&ano=2018
const CHAVES_FILTRO = ["montadora", "modelo", "ano", "categoria", "marca", "precoMin", "precoMax"];

const Home = () => {
  const { ehAdmin } = useSessao();
  const navigate = useNavigate();
  const { adicionarPeca, notificacao, adicionarOposta, recusarOposta, fecharNotificacao } =
    useAdicionarAoCarrinho();
  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Busca, filtros, ordem e página ficam no endereço (a parte depois do "?").
  // Assim, ao abrir uma peça e voltar, o catálogo continua como estava.
  const [params, setParams] = useSearchParams();
  const busca = params.get("q") ?? "";
  const ordem = params.get("ordem") ?? "relevancia";
  const filtros = Object.fromEntries(CHAVES_FILTRO.map((chave) => [chave, params.get(chave) ?? ""]));

  // Texto "12 peças encontradas": recebe o foco quando a página muda
  const contagemRef = useRef(null);

  // Busca as peças no IndexedDB quando a página abre
  useEffect(() => {
    const carregar = async () => {
      try {
        const dados = await listarPecas();
        // A loja mostra só peças ativas. As inativas (RF12) aparecem no painel do admin.
        setPecas(dados.filter(estaAtiva));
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

  const buscar = (texto) => mudarParams({ q: texto, pagina: null });

  // RF04: autocompletar. Usa a mesma nota de relevância da busca (pontuarBusca)
  // e devolve as peças que mais combinam com o texto digitado.
  const sugerirPecas = (texto) =>
    pecas
      .map((peca) => ({ peca, nota: pontuarBusca(peca, texto) }))
      .filter((item) => item.nota > 0)
      .sort((a, b) => b.nota - a.nota)
      .slice(0, MAX_SUGESTOES)
      .map((item) => item.peca);

  // Escolheu uma sugestão: abre direto a página da peça
  const abrirPeca = (peca) => navigate(`/pecas/${peca.id}`);

  // O carrossel só aparece na vitrine "limpa": com busca ou filtro ativo,
  // o cliente quer ver o resultado logo, sem banners empurrando a lista para baixo
  const semBuscaNemFiltro = busca === "" && CHAVES_FILTRO.every((chave) => filtros[chave] === "");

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

  let textoContagem = "";
  if (resultado.length > 0) {
    textoContagem =
      resultado.length === 1 ? "1 peça encontrada" : `${resultado.length} peças encontradas`;
    if (totalPaginas > 1) {
      textoContagem += ` · página ${paginaAtual} de ${totalPaginas}`;
    }
  }

  // ---------- Ações dos cartões ----------

  // Procura a peça do lado oposto (RN-05) na lista que já veio do banco
  const adicionarDoCatalogo = (peca) => {
    const pecaOposta = pecas.find((item) => item.id === peca.par_lado_id) ?? null;
    adicionarPeca(peca, pecaOposta);
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Catálogo de peças"
        subtitulo="A peça certa para o seu veículo, já na primeira compra."
      />

      {semBuscaNemFiltro && <Carrossel banners={banners} />}

      {erro && <MensagemErro mensagem={erro} />}

      {carregando ? (
        <Carregando />
      ) : (
        <div className="catalogo">
          <div className="catalogo__barra">
            <CampoBusca
              valorInicial={busca}
              onBuscar={buscar}
              sugerir={sugerirPecas}
              onEscolher={abrirPeca}
            />
            <Filtros
              valores={filtros}
              opcoes={{
                categorias,
                marcas: listarMarcas(pecas),
                montadoras: listarMontadoras(pecas),
                modelos: listarModelos(pecas, filtros.montadora),
              }}
              onChange={mudarFiltro}
              onLimpar={limparFiltros}
            />
          </div>

          <div className="catalogo__topo">
            {/* tabIndex={-1}: deixa receber foco pelo código, sem entrar na ordem do Tab */}
            <p className="catalogo__contagem" ref={contagemRef} tabIndex={-1} role="status">
              {textoContagem}
            </p>

            <div className="campo catalogo__ordem">
              <label htmlFor="ordenar">Ordenar por</label>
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
          />

          <Paginacao
            paginaAtual={paginaAtual}
            totalPaginas={totalPaginas}
            onMudar={mudarPagina}
          />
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

export default Home;
