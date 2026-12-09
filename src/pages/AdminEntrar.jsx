import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import LayoutConta from "../componentes/LayoutConta";
import CampoTexto from "../componentes/CampoTexto";
import CampoSenha from "../componentes/CampoSenha";
import MensagemErro from "../componentes/MensagemErro";
import { confirmarCodigoAdmin, entrarAdmin } from "../database/usuarios";
import { useSessao } from "../context/useSessao";

// Quando o banco falha (não é senha errada: é o navegador que não respondeu)
const ERRO_INESPERADO = "Não foi possível conferir agora. Tente de novo.";

// RF03: login do administrador em DUAS etapas (RNF02)
//   1ª etapa: usuário (ou e-mail) e senha
//   2ª etapa: código de 6 números enviado por e-mail
const AdminEntrar = () => {
  const { entrar, motivoSaida } = useSessao();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.de ?? "/admin";
  const saiuPorInatividade = motivoSaida === "inatividade";

  const [etapa, setEtapa] = useState("senha"); // "senha" ou "codigo"
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [adminId, setAdminId] = useState(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const codigoRef = useRef(null);

  // Ao chegar na 2ª etapa, o cursor já vai para o campo do código
  useEffect(() => {
    if (etapa === "codigo") codigoRef.current?.focus();
  }, [etapa]);

  const enviarSenha = async (evento) => {
    evento.preventDefault();
    setErro("");
    if (login.trim() === "" || senha === "") {
      setErro("Preencha o usuário e a senha.");
      return;
    }

    setEnviando(true);
    try {
      const resultado = await entrarAdmin(login, senha);
      if (resultado.ok) {
        setAdminId(resultado.adminId);
        setSenha(""); // não deixa a senha parada na memória da tela
        setEtapa("codigo");
      } else {
        setErro(resultado.erro);
      }
    } catch (falha) {
      console.error(falha);
      setErro(ERRO_INESPERADO);
    } finally {
      setEnviando(false); // com ou sem erro, o botão volta a funcionar
    }
  };

  const enviarCodigo = async (evento) => {
    evento.preventDefault();
    setErro("");
    if (!/^\d{6}$/.test(codigo.trim())) {
      setErro("O código tem 6 números.");
      return;
    }

    setEnviando(true);
    try {
      const resultado = await confirmarCodigoAdmin(adminId, codigo);
      if (resultado.ok) {
        entrar(resultado.usuario);
        navigate(destino, { replace: true });
        return;
      }

      setErro(resultado.erro);
      // Código expirado ou conta bloqueada: recomeça pela 1ª etapa
      if (resultado.voltar) {
        setCodigo("");
        setEtapa("senha");
      }
    } catch (falha) {
      console.error(falha);
      setErro(ERRO_INESPERADO);
    } finally {
      setEnviando(false);
    }
  };

  const voltar = () => {
    setCodigo("");
    setErro("");
    setEtapa("senha");
  };

  return (
    <LayoutConta titulo="Área do administrador" subtitulo="Acesso restrito à equipe da loja." admin>

      {saiuPorInatividade && etapa === "senha" && (
        <p className="aviso-simulacao" role="status">
          Sua sessão foi encerrada depois de 30 minutos sem atividade. Entre de novo para continuar.
        </p>
      )}

      {etapa === "senha" ? (
        <form className="form-conta" onSubmit={enviarSenha} noValidate>
          {erro && <MensagemErro mensagem={erro} />}

          <CampoTexto
            id="admin-login"
            rotulo="Usuário ou e-mail"
            autoComplete="username"
            value={login}
            onChange={(evento) => setLogin(evento.target.value)}
          />
          <CampoSenha
            id="admin-senha"
            rotulo="Senha"
            autoComplete="current-password"
            value={senha}
            onChange={(evento) => setSenha(evento.target.value)}
          />

          <p className="form-conta__link-direita">
            <Link to="/esqueci-senha">Esqueci minha senha</Link>
          </p>

          <button type="submit" className="botao botao--destaque" disabled={enviando}>
            {enviando ? "Conferindo..." : "Continuar"}
          </button>
        </form>
      ) : (
        <form className="form-conta" onSubmit={enviarCodigo} noValidate>
          <h2 className="form-conta__titulo">Verificação em duas etapas</h2>
          <p>Enviamos um código de 6 números para o e-mail do administrador. Ele vale por 5 minutos.</p>
          <p className="aviso-simulacao">
            Simulação: veja o código em{" "}
            <Link to="/emails" target="_blank">
              E-mails enviados<span className="sr-only"> (abre em nova aba)</span>
            </Link>
            .
          </p>

          {erro && <MensagemErro mensagem={erro} />}

          <CampoTexto
            id="admin-codigo"
            rotulo="Código"
            ref={codigoRef}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={codigo}
            onChange={(evento) => setCodigo(evento.target.value.replace(/\D/g, ""))}
          />

          <div className="caixa-centro__botoes">
            <button type="submit" className="botao botao--destaque" disabled={enviando}>
              {enviando ? "Conferindo..." : "Entrar"}
            </button>
            <button type="button" className="botao botao--secundario" onClick={voltar}>
              Voltar
            </button>
          </div>
        </form>
      )}
    </LayoutConta>
  );
};

export default AdminEntrar;
