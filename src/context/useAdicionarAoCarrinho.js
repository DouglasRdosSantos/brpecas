import { useState } from "react";
import { useCarrinho } from "./useCarrinho";
import { podeComprar } from "../utils/regrasCarrinho";

// Junta "adicionar ao carrinho" + a notificação que aparece depois.
// Usado no catálogo (Home) e na página da peça, que mostram a mesma coisa.
export const useAdicionarAoCarrinho = () => {
  const { adicionar, quantidadeDe, ladoRecusado, recusarLadoOposto } = useCarrinho();

  // null = nenhuma notificação na tela
  // { ok, mensagem, peca, pecaOposta } = o que mostrar
  const [notificacao, setNotificacao] = useState(null);

  // pecaOposta é opcional: só as peças com lado (ex.: farol esquerdo) têm uma.
  const adicionarPeca = (peca, pecaOposta = null) => {
    const resultado = adicionar(peca);

    // RN-05: oferece a peça do outro lado se ela ainda não está no carrinho,
    // se tem estoque e se o cliente ainda não disse "Não, obrigado" para esta peça.
    const oferecerOposta =
      resultado.ok &&
      pecaOposta !== null &&
      quantidadeDe(pecaOposta.id) === 0 &&
      podeComprar(pecaOposta) &&
      !ladoRecusado(peca.id);

    setNotificacao({ ...resultado, peca, pecaOposta: oferecerOposta ? pecaOposta : null });
  };

  // "Sim, adicionar o lado direito"
  const adicionarOposta = () => {
    adicionarPeca(notificacao.pecaOposta);
  };

  // "Não, obrigado"
  const recusarOposta = () => {
    recusarLadoOposto(notificacao.peca.id);
    setNotificacao(null);
  };

  const fecharNotificacao = () => setNotificacao(null);

  return { adicionarPeca, notificacao, adicionarOposta, recusarOposta, fecharNotificacao };
};
