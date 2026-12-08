import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { useSessao } from "../context/useSessao";
import MenuConta from "./MenuConta";

// Menu do topo. O NavLink coloca a classe "active" sozinho no link da página atual,
// assim o usuário sabe onde está sem precisarmos escrever essa lógica.
// RF04:
// - responsivo: no celular os links ficam atrás do botão "Menu" (no CSS, a partir
//   de 768px de largura o botão some e os links aparecem sempre);
// - visitante vê "Entrar" e "Criar conta"; quem está logado vê foto, nome e atalhos.
const Menu = ({ quantidadeCarrinho = 0 }) => {
  const { usuario, ehAdmin, sair } = useSessao();
  const navigate = useNavigate();
  const [aberto, setAberto] = useState(false); // menu do celular aberto?

  const sairDaConta = () => {
    setAberto(false);
    sair();
    navigate("/");
  };

  // Clicou em qualquer link do menu? Fecha o menu do celular.
  // Um único onClick na <nav> pega os cliques de todos os links (o evento "sobe").
  const fecharAoNavegar = (evento) => {
    if (evento.target.closest("a")) setAberto(false);
  };

  return (
    <header className="menu">
      <div className="container menu__conteudo">
        <Link to="/" className="menu__logo">
          BR <span>Peças</span>
        </Link>

        <button
          type="button"
          className="menu__botao"
          aria-expanded={aberto}
          aria-controls="menu-principal"
          onClick={() => setAberto(!aberto)}
        >
          <span aria-hidden="true">{aberto ? "✕" : "☰"}</span> Menu
          {/* Com o menu fechado no celular, o número do carrinho continua visível */}
          {quantidadeCarrinho > 0 && (
            <>
              <span className="badge">{quantidadeCarrinho}</span>
              <span className="sr-only"> itens no carrinho</span>
            </>
          )}
        </button>

        <nav
          id="menu-principal"
          aria-label="Menu principal"
          className={`menu__nav ${aberto ? "menu__nav--aberto" : ""}`}
          onClick={fecharAoNavegar}
        >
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
            {/* RF11: o cliente logado acompanha os pedidos dele */}
            {usuario && !ehAdmin && (
              <li>
                <NavLink to="/pedidos">Meus pedidos</NavLink>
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
              <li>
                <MenuConta usuario={usuario} ehAdmin={ehAdmin} onSair={sairDaConta} />
              </li>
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
