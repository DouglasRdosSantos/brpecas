import { Link, NavLink } from "react-router";

// Menu do topo. O NavLink coloca a classe "active" sozinho no link da página atual,
// assim o usuário sabe onde está sem precisarmos escrever essa lógica.
const Menu = ({ quantidadeCarrinho = 0 }) => {
  return (
    <header className="menu">
      <div className="container menu__conteudo">
        <Link to="/" className="menu__logo">
          BR <span>Peças</span>
        </Link>

        <nav aria-label="Menu principal">
          <ul className="menu__lista">
            <li>
              {/* "end" faz o Início ficar ativo só na página "/" e não em todas */}
              <NavLink to="/" end>
                Início
              </NavLink>
            </li>
            <li>
              <NavLink to="/pecas/nova">Cadastrar peça</NavLink>
            </li>
            <li>
              <NavLink to="/carrinho">
                Carrinho
                <span className="badge">{quantidadeCarrinho}</span>
                {/* Texto escondido na tela, mas lido pelo leitor de tela */}
                <span className="sr-only"> itens</span>
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Menu;
