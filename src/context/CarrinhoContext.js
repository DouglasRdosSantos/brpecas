import { createContext } from "react";

// O "canal" do carrinho. O CarrinhoProvider coloca os dados aqui
// e qualquer componente lê com o hook useCarrinho().
// Fica num arquivo separado porque o Vite só atualiza a tela sozinho (Fast Refresh)
// em arquivos que exportam apenas componentes.
export const CarrinhoContext = createContext(null);
