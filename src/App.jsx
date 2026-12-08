import { Routes, Route } from "react-router";
import Menu from "./components/Menu";
import Footer from "./components/Footer";
import NaoEncontrada from "./components/NaoEncontrada";
import RotaAdmin from "./components/RotaAdmin";
import RotaCliente from "./components/RotaCliente";
import Home from "./pages/Home";
import PecaPage from "./pages/PecaPage";
import CreatePeca from "./pages/CreatePeca";
import EditPeca from "./pages/EditPeca";
import Carrinho from "./pages/Carrinho";
import Cadastro from "./pages/Cadastro";
import Entrar from "./pages/Entrar";
import EsqueciSenha from "./pages/EsqueciSenha";
import RedefinirSenha from "./pages/RedefinirSenha";
import LinkDoEmail from "./pages/LinkDoEmail";
import AdminEntrar from "./pages/AdminEntrar";
import Painel from "./pages/Painel";
import GerenciarPecas from "./pages/GerenciarPecas";
import GerenciarPedidos from "./pages/GerenciarPedidos";
import AdminPedido from "./pages/AdminPedido";
import GerenciarCupons from "./pages/GerenciarCupons";
import GerenciarDevolucoes from "./pages/GerenciarDevolucoes";
import GerenciarAdmins from "./pages/GerenciarAdmins";
import Emails from "./pages/Emails";
import Termos from "./pages/Termos";
import Checkout from "./pages/Checkout";
import PedidoPage from "./pages/PedidoPage";
import MeusPedidos from "./pages/MeusPedidos";
import MinhaConta from "./pages/MinhaConta";
import MeusCartoes from "./pages/MeusCartoes";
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
          {/* Loja */}
          <Route path="/" element={<Home />} />
          <Route path="/pecas/:id" element={<PecaPage />} />
          <Route path="/carrinho" element={<Carrinho />} />

          {/* Compra: o RotaCliente manda para o login quem não entrou (RF07) */}
          <Route path="/checkout" element={<RotaCliente><Checkout /></RotaCliente>} />
          <Route path="/pedidos" element={<RotaCliente><MeusPedidos /></RotaCliente>} />
          {/* Minha conta: cliente ou admin (a própria página manda para o login quem não entrou) */}
          <Route path="/conta" element={<MinhaConta />} />
          <Route path="/conta/cartoes" element={<RotaCliente><MeusCartoes /></RotaCliente>} />
          <Route path="/pedidos/:id" element={<RotaCliente><PedidoPage /></RotaCliente>} />

          {/* Conta do cliente */}
          <Route path="/cadastro" element={<Cadastro />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/esqueci-senha" element={<EsqueciSenha />} />
          <Route path="/redefinir-senha/:token" element={<RedefinirSenha />} />
          <Route path="/verificar-email/:token" element={<LinkDoEmail acao="verificar" />} />
          <Route path="/termos" element={<Termos />} />

          {/* Administrador: o RotaAdmin manda para o login quem não é admin */}
          <Route path="/admin/entrar" element={<AdminEntrar />} />
          <Route path="/desbloquear/:token" element={<LinkDoEmail acao="desbloquear" />} />
          <Route path="/admin" element={<RotaAdmin><Painel /></RotaAdmin>} />
          <Route path="/admin/pecas" element={<RotaAdmin><GerenciarPecas /></RotaAdmin>} />
          <Route path="/admin/pedidos" element={<RotaAdmin><GerenciarPedidos /></RotaAdmin>} />
          <Route path="/admin/pedidos/:id" element={<RotaAdmin><AdminPedido /></RotaAdmin>} />
          <Route path="/admin/cupons" element={<RotaAdmin><GerenciarCupons /></RotaAdmin>} />
          <Route path="/admin/devolucoes" element={<RotaAdmin><GerenciarDevolucoes /></RotaAdmin>} />
          <Route path="/admin/administradores" element={<RotaAdmin><GerenciarAdmins /></RotaAdmin>} />
          <Route path="/pecas/nova" element={<RotaAdmin><CreatePeca /></RotaAdmin>} />
          <Route path="/pecas/:id/editar" element={<RotaAdmin><EditPeca /></RotaAdmin>} />

          {/* Simulação: caixa com os e-mails que o sistema "enviou" */}
          <Route path="/emails" element={<Emails />} />

          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
};

export default App;
