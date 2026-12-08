import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { SessaoContext } from "./SessaoContext";

// A sessão fica no localStorage: o cliente continua logado ao recarregar a página.
// Guardamos só { id, nome, email, perfil, foto }: nunca a senha.
//
// ATENÇÃO: no navegador dá para editar o localStorage e "virar admin".
// Num sistema real, quem confere o perfil é o servidor, a cada pedido.
const CHAVE = "br-pecas-sessao";
const CHAVE_ATIVIDADE = "br-pecas-ultima-atividade";
const LIMITE_INATIVIDADE = 30 * 60 * 1000; // RNF03: 30 minutos (em milissegundos)

const inativoDemais = () =>
  Date.now() - Number(localStorage.getItem(CHAVE_ATIVIDADE) || 0) > LIMITE_INATIVIDADE;

const apagarSessao = () => {
  localStorage.removeItem(CHAVE);
  localStorage.removeItem(CHAVE_ATIVIDADE);
};

// Lê a sessão guardada. Devolve { usuario, motivoSaida }.
// Esta função só LÊ (não apaga nada): o React pode chamá-la duas vezes
// no modo de desenvolvimento (StrictMode), e o resultado tem que ser o mesmo.
const lerSessaoSalva = () => {
  try {
    const usuario = JSON.parse(localStorage.getItem(CHAVE));
    if (!usuario?.id) return { usuario: null, motivoSaida: null };

    // Admin que ficou 30 minutos sem mexer (ou fechou a aba e voltou depois): sai
    if (usuario.perfil === "admin" && inativoDemais()) {
      return { usuario: null, motivoSaida: "inatividade" };
    }
    return { usuario, motivoSaida: null };
  } catch {
    return { usuario: null, motivoSaida: null };
  }
};

export const SessaoProvider = ({ children }) => {
  // motivoSaida: "inatividade" quando o sistema tirou o admin por tempo parado.
  // A tela de login do admin usa isso para explicar o que aconteceu.
  const [sessao, setSessao] = useState(lerSessaoSalva);
  const { usuario, motivoSaida } = sessao;
  const navigate = useNavigate();

  // Sem ninguém logado, garante que não sobrou sessão velha no localStorage
  useEffect(() => {
    if (!usuario) apagarSessao();
  }, [usuario]);

  const entrar = (dadosUsuario) => {
    localStorage.setItem(CHAVE, JSON.stringify(dadosUsuario));
    localStorage.setItem(CHAVE_ATIVIDADE, String(Date.now()));
    setSessao({ usuario: dadosUsuario, motivoSaida: null });
  };

  const sair = () => {
    apagarSessao();
    setSessao({ usuario: null, motivoSaida: null });
  };

  // Atualiza dados de quem está logado sem sair (ex.: trocou a foto, RF04)
  const atualizarUsuario = (mudancas) => {
    const atualizado = { ...usuario, ...mudancas };
    localStorage.setItem(CHAVE, JSON.stringify(atualizado));
    setSessao({ usuario: atualizado, motivoSaida: null });
  };

  // RNF03: só para o administrador, encerra a sessão depois de 30 minutos sem atividade.
  useEffect(() => {
    if (usuario?.perfil !== "admin") return;

    // Cada clique, tecla ou rolagem conta como atividade.
    // Para não gravar no localStorage a cada pixel rolado, grava no máximo a cada 5 segundos.
    let ultimaGravacao = 0;
    const registrarAtividade = () => {
      const agora = Date.now();
      if (agora - ultimaGravacao > 5000) {
        ultimaGravacao = agora;
        localStorage.setItem(CHAVE_ATIVIDADE, String(agora));
      }
    };
    const eventos = ["pointerdown", "keydown", "scroll"];
    eventos.forEach((evento) => window.addEventListener(evento, registrarAtividade));

    // A cada 15 segundos, confere se o tempo acabou
    const relogio = setInterval(() => {
      if (inativoDemais()) {
        apagarSessao();
        setSessao({ usuario: null, motivoSaida: "inatividade" });
        navigate("/admin/entrar");
      }
    }, 15000);

    // Limpeza: roda quando o admin sai (ou o componente some)
    return () => {
      eventos.forEach((evento) => window.removeEventListener(evento, registrarAtividade));
      clearInterval(relogio);
    };
  }, [usuario, navigate]);

  return (
    <SessaoContext.Provider
      value={{
        usuario,
        ehAdmin: usuario?.perfil === "admin",
        motivoSaida,
        entrar,
        sair,
        atualizarUsuario,
      }}
    >
      {children}
    </SessaoContext.Provider>
  );
};
