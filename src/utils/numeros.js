// Contas com dinheiro. Funções "puras", usadas pelas telas e pelo banco.

// Arredonda para 2 casas (centavos): 10.005 vira 10.01.
// Sem isso, contas com decimais no JavaScript dão coisas como 0.1 + 0.2 = 0.30000000000000004.
export const arredondar = (valor) => Math.round(valor * 100) / 100;
