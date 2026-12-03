import { Link, NavLink, useNavigate } from "react-router";
import { useSessao } from "../context/useSessao";

// Menu do topo. O NavLink coloca a classe "active" sozinho no link da página atual,
// assim o usuário sabe onde está sem precisarmos escrever essa lógica.
// RF04: visitante vê "Entrar" e "Criar conta"; quem está logado vê o próprio nome.
const Menu = ({ quantidadeCarrinho = 0 }) => {
  const { usuario, ehAdmin, sair } = useSessao();
  const navigate = useNavigate();

  const sairDaConta = () => {
    sair();
    navigate("/");
  };

  // "Douglas Ribeiro dos Santos" vira "Douglas"
  const primeiroNome = usuario?.nome.split(" ")[0];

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
            {ehAdmin && (
              <li>
                <NavLink to="/admin" end>
                  Painel
                </NavLink>
              </li>
            )}
            <li>
              <NavLink to="/carrinho">
                Carrinho
                <span className="badge">{quantidadeCarrinho}</span>
                {/* Texto escondido na tela, mas lido pelo leitor de tela */}
                <span className="sr-only"> itens</span>
              </NavLink>
            </li>

            {usuario ? (
              <>
                <li className="menu__usuario">
                  {/* No lugar da foto, a primeira letra do nome */}
                  <span className="avatar" aria-hidden="true">
                    {primeiroNome.charAt(0).toUpperCase()}
                  </span>
                  Olá, {primeiroNome}
                </li>
                <li>
                  <button type="button" className="menu__sair" onClick={sairDaConta}>
                    Sair
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink to="/entrar">Entrar</NavLink>
                </li>
                <li>
                  <NavLink to="/cadastro">Criar conta</NavLink>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Menu;
