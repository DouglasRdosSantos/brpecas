import { Routes, Route } from "react-router";
import Menu from "./components/Menu";
import Footer from "./components/Footer";
import NaoEncontrada from "./components/NaoEncontrada";
import Home from "./pages/Home";
import PecaPage from "./pages/PecaPage";
import CreatePeca from "./pages/CreatePeca";
import EditPeca from "./pages/EditPeca";
import Carrinho from "./pages/Carrinho";
import { useCarrinho } from "./context/useCarrinho";

// O BrowserRouter NÃO fica aqui: ele está no main.jsx, envolvendo o App inteiro.
const App = () => {
  // Soma das quantidades no carrinho (aparece no menu)
  const { totalItens: quantidadeCarrinho } = useCarrinho();

  return (
    <div className="app">
      {/* Link para quem navega pelo teclado pular direto para o conteúdo */}
      <a href="#conteudo" className="pular-link">
        Pular para o conteúdo
      </a>

      <Menu quantidadeCarrinho={quantidadeCarrinho} />

      <main id="conteudo" className="container conteudo">
        {/* O React Router escolhe a rota mais específica, então
            "/pecas/nova" não é confundida com "/pecas/:id" */}
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/pecas/nova" element={<CreatePeca />} />
          <Route path="/pecas/:id/editar" element={<EditPeca />} />
          <Route path="/pecas/:id" element={<PecaPage />} />
          <Route path="/carrinho" element={<Carrinho />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
};

export default App;
