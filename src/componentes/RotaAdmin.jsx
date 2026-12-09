import { Navigate, useLocation } from "react-router";
import { useSessao } from "../context/useSessao";

// Protege as páginas do administrador (painel, cadastrar e editar peça).
// Quem não é admin vai para o login do admin; depois de entrar, volta para onde queria ir.
//   <Route path="/admin" element={<RotaAdmin><Painel /></RotaAdmin>} />
const RotaAdmin = ({ children }) => {
  const { ehAdmin } = useSessao();
  const location = useLocation();

  if (!ehAdmin) {
    return <Navigate to="/admin/entrar" replace state={{ de: location.pathname }} />;
  }
  return children;
};

export default RotaAdmin;
