import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";
import { CarrinhoProvider } from "./context/CarrinhoProvider";
import { SessaoProvider } from "./context/SessaoProvider";
import "./index.css";

// O BrowserRouter fica SOMENTE aqui, envolvendo o App inteiro.
// Assim todos os componentes (Menu, páginas, cards) podem usar Link, NavLink e useParams.
// Os Providers também envolvem o App: qualquer componente lê a sessão com useSessao()
// e o carrinho com useCarrinho(). O SessaoProvider fica DENTRO do BrowserRouter
// porque usa o navigate (para mandar o admin inativo de volta ao login).
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <SessaoProvider>
        <CarrinhoProvider>
          <App />
        </CarrinhoProvider>
      </SessaoProvider>
    </BrowserRouter>
  </StrictMode>
);
