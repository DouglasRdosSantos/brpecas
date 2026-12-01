// Cria o formatador UMA vez só e reaproveita em todas as chamadas.
// Ele transforma 289.9 em "R$ 289,90" (padrão brasileiro).
const formatador = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

// Função usada em todos os componentes que mostram preço.
// Se um dia o formato mudar, basta alterar este arquivo.
export const formatarPreco = (valor) => {
  return formatador.format(valor);
};
