import { Link } from "react-router";
import Logo from "./Logo";

// Rodapé azul-marinho, no mesmo padrão do cabeçalho: logo, links de apoio e a equipe.
// O ano é calculado com new Date() para não precisar ser atualizado à mão.
const Footer = () => {
  const ano = new Date().getFullYear();

  return (
    <footer className="rodape">
      <div className="container rodape__linha">
        <div className="rodape__marca">
          <Logo />
          <p>A peça certa para o seu veículo, já na primeira compra.</p>
        </div>
        <nav aria-label="Links do rodapé">
          <ul className="rodape__links">
            <li>
              <Link to="/catalogo">Catálogo</Link>
            </li>
            <li>
              <Link to="/pedidos">Rastrear pedido</Link>
            </li>
            <li>
              <Link to="/termos">Termos de Uso e Privacidade</Link>
            </li>
            <li>
              <Link to="/admin">Área do administrador</Link>
            </li>
            <li>
              <Link to="/emails">E-mails enviados (simulação)</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="container rodape__creditos">
        <p>Equipe: Douglas Ribeiro dos Santos e Gustavo Machado</p>
        <p>&copy; {ano} BRPeças. Projeto do curso técnico em Desenvolvimento de Sistemas.</p>
      </div>
    </footer>
  );
};

export default Footer;
