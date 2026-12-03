import { useContext } from "react";
import { SessaoContext } from "./SessaoContext";

// Atalho para saber quem está logado:
//   const { usuario, ehAdmin, motivoSaida, entrar, sair } = useSessao();
export const useSessao = () => {
  const sessao = useContext(SessaoContext);

  if (!sessao) {
    throw new Error("useSessao precisa estar dentro do <SessaoProvider>.");
  }
  return sessao;
};
