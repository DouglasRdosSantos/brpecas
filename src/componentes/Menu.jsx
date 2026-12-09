import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import Logo from "./Logo";
import Icone from "./Icone";
import CampoBusca from "./CampoBusca";
import MenuConta from "./MenuConta";
import { categorias } from "../dados/categorias";
import usePecasAtivas from "../hooks/usePecasAtivas";
import { useSessao } from "../context/useSessao";
import { sugerirPecas } from "../utils/filtrarPecas";

// Cabeçalho da loja, no padrão do protótipo das telas (RF04):
// 1. barra azul-marinho: logo, busca central com autocompletar, conta e carrinho;
// 2. barra branca: as categorias e o atalho "Rastrear pedido".
// simples={true}: login e compra mostram só o logo e "Compra 100% segura",
// para o cliente não se distrair no meio da compra (como no protótipo).
const Menu = ({ quantidadeCarrinho = 0, simples = false }) => {
  const { usuario, ehAdmin, sair } = useSessao();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  // Peças à venda, para as sugestões da busca
  const { pecas } = usePecasAtivas();

  const noCatalogo = pathname === "/catalogo";
  const categoriaAtual = noCatalogo ? params.get("categoria") : null;
  const buscaAtual = noCatalogo ? (params.get("q") ?? "") : "";

  const sairDaConta = () => {
    sair();
    navigate("/");
  };

  // Buscar leva ao catálogo com o texto no endereço (/catalogo?q=farol)
  const buscar = (texto) => {
    const termo = texto.trim();
    navigate(termo ? `/catalogo?q=${encodeURIComponent(termo)}` : "/catalogo");
  };

  if (simples) {
    return (
      <header className="topo">
        <div className="topo__barra">
          <div className="container topo__linha">
            <Logo />
            <p className="topo__seguro">
              <Icone nome="cadeado" /> Compra 100% segura
            </p>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="topo">
      <div className="topo__barra">
        <div className="container topo__linha">
          <Logo />

          {/* key: quando a busca do endereço muda, o campo recomeça com o texto novo */}
          <CampoBusca
            key={buscaAtual}
            valorInicial={buscaAtual}
            onBuscar={buscar}
            sugerir={(texto) => sugerirPecas(pecas, texto)}
            onEscolher={(peca) => navigate(`/pecas/${peca.id}`)}
          />

          <div className="topo__acoes">
            {usuario ? (
              <MenuConta usuario={usuario} ehAdmin={ehAdmin} onSair={sairDaConta} />
            ) : (
              // Visitante (RF04): "Entrar/Cadastrar" no lugar da foto e do nome
              <Link to="/entrar" className="conta__botao">
                <span className="avatar avatar--visitante" aria-hidden="true">
                  <Icone nome="usuario" />
                </span>
                <span className="conta__textos">
                  <span className="conta__ola">Olá, visitante</span>
                  <span className="conta__acao">Entrar ou cadastrar</span>
                </span>
              </Link>
            )}

            <Link to="/carrinho" className="topo__carrinho">
              <Icone nome="carrinho" tamanho={28} />
              <span className="topo__badge" aria-hidden="true">
                {quantidadeCarrinho}
              </span>
              <span className="sr-only">
                Carrinho, {quantidadeCarrinho} {quantidadeCarrinho === 1 ? "item" : "itens"}
              </span>
            </Link>
          </div>
        </div>
      </div>

      <nav className="categorias" aria-label="Categorias">
        <div className="container categorias__linha">
          {/* No celular a lista rola para o lado (só ela, nunca a página inteira) */}
          <ul className="categorias__lista">
            <li>
              <Link
                to="/catalogo"
                aria-current={noCatalogo && !categoriaAtual ? "page" : undefined}
              >
                Todas as peças
              </Link>
            </li>
            {categorias.map((categoria) => (
              <li key={categoria}>
                <Link
                  to={`/catalogo?categoria=${encodeURIComponent(categoria)}`}
                  aria-current={categoriaAtual === categoria ? "page" : undefined}
                >
                  {categoria}
                </Link>
              </li>
            ))}
          </ul>

          {/* O administrador não tem pedidos: no lugar do rastreio, o atalho do painel */}
          {ehAdmin ? (
            <Link to="/admin" className="categorias__atalho">
              <Icone nome="painel" /> Painel do administrador
            </Link>
          ) : (
            <Link to="/pedidos" className="categorias__atalho">
              <Icone nome="caminhao" /> Rastrear pedido
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Menu;
