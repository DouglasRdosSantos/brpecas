// Rodapé com o nome da loja, a equipe e o ano.
// O ano é calculado com new Date() para não precisar ser atualizado à mão.
const Footer = () => {
  const ano = new Date().getFullYear();

  return (
    <footer className="rodape">
      <div className="container">
        <p className="rodape__loja">BR Peças</p>
        <p>Equipe: Douglas Ribeiro dos Santos e Gustavo Machado</p>
        <p>&copy; {ano} BR Peças. Projeto do curso técnico em Desenvolvimento de Sistemas.</p>
      </div>
    </footer>
  );
};

export default Footer;
