import { Link } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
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
          <Link to="/" className="painel__atalho">
            <strong>Gerenciar catálogo</strong>
            <span>Buscar, editar e excluir peças.</span>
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
