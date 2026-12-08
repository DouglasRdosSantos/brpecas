// Regras de quantidade do carrinho. São funções "puras": recebem a peça e
// devolvem um resultado, sem mexer em estado. Assim dá para reusar em qualquer tela.

// RN-03: item de segurança anda de 2 em 2; os outros, de 1 em 1.
export const passoQuantidade = (peca) => (peca.item_seguranca ? 2 : 1);

// RF12: o administrador pode inativar uma peça (ela sai de linha, mas não é apagada).
// Peças antigas, gravadas antes do RF12, não têm o campo "ativo": contam como ativas.
export const estaAtiva = (peca) => peca.ativo !== false;

// O máximo que dá para comprar é o estoque.
// Para item de segurança, o maior número PAR que cabe no estoque (estoque 5 → máximo 4).
// Peça inativa: máximo 0. Assim o carrinho, o catálogo e o checkout tratam
// a peça como indisponível sem precisar de um "if" novo em cada tela.
export const quantidadeMaxima = (peca) => {
  if (!estaAtiva(peca)) return 0;
  const estoque = Math.max(0, Math.floor(Number(peca.estoque) || 0));
  return peca.item_seguranca ? estoque - (estoque % 2) : estoque;
};

// Dá para comprar se o estoque cobre pelo menos um "passo" (1 unidade, ou 1 par).
export const podeComprar = (peca) => quantidadeMaxima(peca) >= passoQuantidade(peca);

// Transforma qualquer quantidade pedida numa quantidade válida:
// - nunca menos que o passo (1, ou 2 no item de segurança);
// - nunca mais que o estoque;
// - item de segurança: número ímpar sobe para o próximo par (3 → 4).
export const ajustarQuantidade = (peca, desejada) => {
  const passo = passoQuantidade(peca);
  const maxima = quantidadeMaxima(peca);
  let quantidade = Math.floor(Number(desejada));

  if (!Number.isFinite(quantidade) || quantidade < passo) quantidade = passo;
  if (quantidade > maxima) quantidade = maxima;
  // A máxima é sempre par no item de segurança, então somar 1 nunca passa dela
  if (quantidade % passo !== 0) quantidade += 1;

  return quantidade;
};

// Explica para o cliente por que a quantidade que ele pediu foi trocada.
// Devolve "" quando não houve ajuste.
export const motivoAjuste = (peca, desejada, final) => {
  const pedida = Math.floor(Number(desejada));
  if (pedida === final) return "";

  const passo = passoQuantidade(peca);
  if (!Number.isFinite(pedida) || pedida < passo) {
    return `A quantidade mínima é ${passo}. Para tirar a peça, use o botão Remover.`;
  }
  if (pedida > quantidadeMaxima(peca)) {
    return peca.item_seguranca
      ? `O máximo é ${final}: vendido em pares e temos ${peca.estoque} em estoque.`
      : `Só temos ${final} em estoque.`;
  }
  return `Item de segurança é vendido em pares: quantidade ajustada para ${final}.`;
};
