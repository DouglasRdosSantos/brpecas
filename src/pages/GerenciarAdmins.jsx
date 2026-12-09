import { useEffect, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { desbloquearPeloPainel, listarAdmins } from "../database/usuarios";
import { useSessao } from "../context/useSessao";

// RNF03: um administrador bloqueado (5 tentativas erradas seguidas) pode ser
// desbloqueado pelo link do e-mail OU por outro administrador, por esta página.
const GerenciarAdmins = () => {
  const { usuario } = useSessao();
  const [admins, setAdmins] = useState(null); // null = carregando
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [desbloqueandoId, setDesbloqueandoId] = useState(null);

  useEffect(() => {
    let ignorar = false;
    listarAdmins(usuario.id)
      .then((lista) => {
        if (!ignorar) setAdmins(lista);
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setErro("Não foi possível carregar os administradores.");
      });
    return () => {
      ignorar = true;
    };
  }, [usuario.id]);

  const desbloquear = async (admin) => {
    if (!window.confirm(`Desbloquear a conta de ${admin.nome}? Ela recebe um e-mail avisando.`)) return;

    setDesbloqueandoId(admin.id);
    setErro("");
    setAviso("");
    try {
      const resultado = await desbloquearPeloPainel(usuario.id, admin.id);
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      setAdmins(await listarAdmins(usuario.id));
      setAviso(`A conta de ${admin.nome} foi desbloqueada.`);
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível desbloquear. Tente de novo.");
    } finally {
      setDesbloqueandoId(null);
    }
  };

  if (admins === null && erro) return <MensagemErro mensagem={erro} />;
  if (admins === null) return <Carregando />;

  return (
    <>
      <CabecalhoPagina
        titulo="Administradores"
        subtitulo="Contas bloqueadas depois de 5 tentativas erradas podem ser desbloqueadas aqui."
      />

      {erro && <MensagemErro mensagem={erro} />}
      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      <div className="tabela-wrapper">
        <table className="tabela gerenciar__tabela">
          <caption>{admins.length} administradores</caption>
          <thead>
            <tr>
              <th scope="col">Nome</th>
              <th scope="col">Usuário</th>
              <th scope="col">E-mail</th>
              <th scope="col">Situação</th>
              <th scope="col">Ação</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin) => {
              const souEu = admin.id === usuario.id;
              return (
                <tr key={admin.id}>
                  <td>
                    {admin.nome}
                    {souEu && " (você)"}
                  </td>
                  <td>{admin.usuario}</td>
                  <td>{admin.email}</td>
                  <td>
                    {admin.bloqueado ? (
                      <span className="selo selo--cancelado">Bloqueada</span>
                    ) : (
                      <span className="selo selo--sucesso">Ativa</span>
                    )}
                    {!admin.bloqueado && admin.tentativas_falhas > 0 && (
                      <span className="campo__dica">
                        {" "}
                        {admin.tentativas_falhas} de 5 tentativas erradas
                      </span>
                    )}
                  </td>
                  <td>
                    {admin.bloqueado && !souEu ? (
                      <button
                        type="button"
                        className="botao botao--primario"
                        disabled={desbloqueandoId !== null}
                        onClick={() => desbloquear(admin)}
                      >
                        {desbloqueandoId === admin.id ? "Desbloqueando..." : "Desbloquear"}
                        <span className="sr-only"> a conta de {admin.nome}</span>
                      </button>
                    ) : (
                      <span className="campo__dica">Nada a fazer</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p>
        <Link to="/admin">Voltar ao painel</Link>
      </p>
    </>
  );
};

export default GerenciarAdmins;
