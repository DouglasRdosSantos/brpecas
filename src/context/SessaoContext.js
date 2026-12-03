import { createContext } from "react";

// Quem está logado. O SessaoProvider coloca os dados aqui
// e qualquer componente lê com o hook useSessao().
export const SessaoContext = createContext(null);
