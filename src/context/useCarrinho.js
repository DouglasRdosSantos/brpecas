import { useContext } from "react";
import { CarrinhoContext } from "./CarrinhoContext";

// Atalho para ler o carrinho em qualquer componente:
//   const { itens, adicionar } = useCarrinho();
export const useCarrinho = () => {
  const carrinho = useContext(CarrinhoContext);

  if (!carrinho) {
    throw new Error("useCarrinho precisa estar dentro do <CarrinhoProvider>.");
  }
  return carrinho;
};
