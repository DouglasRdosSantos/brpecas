import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App.jsx";
import "./index.css";

// O BrowserRouter fica SOMENTE aqui, envolvendo o App inteiro.
// Assim todos os componentes (Menu, páginas, cards) podem usar Link, NavLink e useParams.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
