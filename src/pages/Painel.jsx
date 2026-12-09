import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import { useSessao } from "../context/useSessao";

// Página inicial do administrador (para onde ele vai depois do login, RF03)
const Painel = () => {
  const { usuario } = useSessao();

  return (
    <>
      <CabecalhoPagina titulo="Painel do administrador" subtitulo={`Olá, ${usuario.nome}.`} />

      <ul className="painel">
        <li>
          <Link to="/pecas/nova" className="painel__atalho">
            <strong>Cadastrar peça</strong>
            <span>Nova peça no catálogo, com veículos compatíveis.</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/pecas" className="painel__atalho">
            <strong>Gerenciar peças</strong>
            <span>Buscar, editar, inativar peças e atualizar o estoque.</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/importar" className="painel__atalho">
            <strong>Importar do fornecedor</strong>
            <span>Trazer para a loja as peças novas do catálogo do fornecedor (API).</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/pedidos" className="painel__atalho">
            <strong>Gerenciar pedidos</strong>
            <span>Mudar a situação, informar o rastreio, conferir o chassi e cancelar.</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/cupons" className="painel__atalho">
            <strong>Cupons e vales-presente</strong>
            <span>Criar, editar e desativar códigos de desconto.</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/devolucoes" className="painel__atalho">
            <strong>Devoluções e garantia</strong>
            <span>Analisar, aprovar ou recusar e definir quem paga o frete.</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/administradores" className="painel__atalho">
            <strong>Administradores</strong>
            <span>Ver as contas e desbloquear um administrador bloqueado.</span>
          </Link>
        </li>
        <li>
          <Link to="/emails" className="painel__atalho">
            <strong>E-mails enviados</strong>
            <span>Simulação da caixa de e-mails do sistema.</span>
          </Link>
        </li>
      </ul>

      <p className="painel__nota">
        Por segurança, a sessão do administrador é encerrada depois de 30 minutos sem atividade.
      </p>
    </>
  );
};

export default Painel;
