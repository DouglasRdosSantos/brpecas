import { Routes, Route, matchPath, useLocation } from "react-router";
import Menu from "./componentes/Menu";
import FaixaConfianca from "./componentes/FaixaConfianca";
import Footer from "./componentes/Footer";
import NaoEncontrada from "./componentes/NaoEncontrada";
import RotaAdmin from "./componentes/RotaAdmin";
import RotaCliente from "./componentes/RotaCliente";
import Inicio from "./pages/Inicio";
import Catalogo from "./pages/Catalogo";
import PecaDetalhe from "./pages/PecaDetalhe";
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
import ImportarPecas from "./pages/ImportarPecas";
import GerenciarPedidos from "./pages/GerenciarPedidos";
import AdminPedido from "./pages/AdminPedido";
import GerenciarCupons from "./pages/GerenciarCupons";
import GerenciarDevolucoes from "./pages/GerenciarDevolucoes";
import GerenciarAdmins from "./pages/GerenciarAdmins";
import Emails from "./pages/Emails";
import Termos from "./pages/Termos";
import Checkout from "./pages/Checkout";
import PedidoPage from "./pages/PedidoPage";
import Pagamento from "./pages/Pagamento";
import MeusPedidos from "./pages/MeusPedidos";
import MinhaConta from "./pages/MinhaConta";
import MeusCartoes from "./pages/MeusCartoes";
import { useCarrinho } from "./context/useCarrinho";

// Telas de conta: usam a moldura dividida do protótipo (LayoutConta), de ponta a ponta
const ROTAS_CONTA = [
  "/entrar",
  "/cadastro",
  "/esqueci-senha",
  "/redefinir-senha/:token",
  "/admin/entrar",
];

// Telas com o cabeçalho simples (só o logo e "Compra 100% segura"), como no protótipo:
// as de conta e as etapas de entrega e pagamento, para o cliente não se distrair
const ROTAS_CABECALHO_SIMPLES = [...ROTAS_CONTA, "/checkout", "/pedidos/:id/pagamento"];

// A faixa verde com as garantias da loja aparece no início e no catálogo
const ROTAS_FAIXA = ["/", "/catalogo"];

// O endereço atual combina com algum da lista? (matchPath entende o ":token" e o ":id")
const combina = (rotas, pathname) => rotas.some((rota) => matchPath(rota, pathname));

// O BrowserRouter NÃO fica aqui: ele está no main.jsx, envolvendo o App inteiro.
const App = () => {
  // Soma das quantidades no carrinho (aparece no menu)
  const { totalItens: quantidadeCarrinho } = useCarrinho();
  const { pathname } = useLocation();
  const telaConta = combina(ROTAS_CONTA, pathname);

  return (
    <div className="app">
      {/* Link para quem navega pelo teclado pular direto para o conteúdo */}
      <a href="#conteudo" className="pular-link">
        Pular para o conteúdo
      </a>

      <Menu
        quantidadeCarrinho={quantidadeCarrinho}
        simples={combina(ROTAS_CABECALHO_SIMPLES, pathname)}
      />
      {combina(ROTAS_FAIXA, pathname) && <FaixaConfianca />}

      {/* tabIndex={-1}: o link "Pular para o conteúdo" consegue levar o foco até aqui */}
      <main
        id="conteudo"
        tabIndex={-1}
        className={telaConta ? "conteudo conteudo--conta" : "container conteudo"}
      >
        {/* O React Router escolhe a rota mais específica, então
            "/pecas/nova" não é confundida com "/pecas/:id" */}
        <Routes>
          {/* Loja */}
          <Route path="/" element={<Inicio />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="/pecas/:id" element={<PecaDetalhe />} />
          <Route path="/carrinho" element={<Carrinho />} />

          {/* Compra: o RotaCliente manda para o login quem não entrou (RF07) */}
          <Route path="/checkout" element={<RotaCliente><Checkout /></RotaCliente>} />
          {/* Meus pedidos: lista à esquerda e o pedido escolhido à direita (rota filha) */}
          <Route path="/pedidos" element={<RotaCliente><MeusPedidos /></RotaCliente>}>
            <Route path=":id" element={<PedidoPage />} />
          </Route>
          {/* Pagamento: etapa 4 da compra, fora da lista de pedidos */}
          <Route
            path="/pedidos/:id/pagamento"
            element={<RotaCliente><Pagamento /></RotaCliente>}
          />
          {/* Minha conta: cliente ou admin (a própria página manda para o login quem não entrou) */}
          <Route path="/conta" element={<MinhaConta />} />
          <Route path="/conta/cartoes" element={<RotaCliente><MeusCartoes /></RotaCliente>} />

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
          <Route path="/admin/importar" element={<RotaAdmin><ImportarPecas /></RotaAdmin>} />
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
