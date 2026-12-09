import { Link } from "react-router";

// Usada na rota "*" (página que não existe) e quando uma peça não é encontrada.
const NaoEncontrada = () => {
  return (
    <section className="nao-encontrada">
      <h1>Não encontrado</h1>
      <p>A página ou peça que você procura não existe ou foi removida.</p>
      <Link to="/" className="botao botao--primario">
        Voltar para o início
      </Link>
    </section>
  );
};

export default NaoEncontrada;
