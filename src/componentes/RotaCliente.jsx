import { Link, Navigate, useLocation } from "react-router";
import { useSessao } from "../context/useSessao";

// Protege as páginas que exigem login de CLIENTE (finalizar compra, ver pedido).
// Visitante vai para o login e, depois de entrar, volta para onde queria ir (RF07).
const RotaCliente = ({ children }) => {
  const { usuario } = useSessao();
  const location = useLocation();

  if (!usuario) {
    return <Navigate to="/entrar" replace state={{ de: location.pathname }} />;
  }

  // O administrador não tem CPF/CNPJ nem endereço: não compra pela loja
  if (usuario.perfil !== "cliente") {
    return (
      <section className="caixa-centro">
        <h1>Área do cliente</h1>
        <p>Para comprar, saia da conta de administrador e entre com uma conta de cliente.</p>
        <Link to="/catalogo" className="botao botao--primario">
          Voltar ao catálogo
        </Link>
      </section>
    );
  }

  return children;
};

export default RotaCliente;
