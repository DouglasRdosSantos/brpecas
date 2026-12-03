import { Link } from "react-router";

// Rodapé com o nome da loja, a equipe, o ano e links de apoio.
// O ano é calculado com new Date() para não precisar ser atualizado à mão.
const Footer = () => {
  const ano = new Date().getFullYear();

  return (
    <footer className="rodape">
      <div className="container">
        <p className="rodape__loja">BR Peças</p>
        <nav aria-label="Links do rodapé">
          <ul className="rodape__links">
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
        <p>Equipe: Douglas Ribeiro dos Santos e Gustavo Machado</p>
        <p>&copy; {ano} BR Peças. Projeto do curso técnico em Desenvolvimento de Sistemas.</p>
      </div>
    </footer>
  );
};

export default Footer;
