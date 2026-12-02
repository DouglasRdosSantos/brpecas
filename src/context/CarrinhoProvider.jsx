import { useCallback, useEffect, useState } from "react";
import { CarrinhoContext } from "./CarrinhoContext";
import {
  ajustarQuantidade,
  passoQuantidade,
  podeComprar,
  quantidadeMaxima,
} from "../utils/regrasCarrinho";

// O carrinho fica no localStorage do navegador: continua lá ao recarregar a página.
// Ele guarda só { id, quantidade }. Nome, preço e estoque vêm sempre do banco,
// assim uma mudança de preço feita pelo administrador já aparece no carrinho.
const CHAVE = "br-pecas-carrinho";
const CHAVE_RECUSADOS = "br-pecas-lados-recusados";

// Lê uma lista salva no localStorage ou no sessionStorage
const lerLista = (armazenamento, chave) => {
  try {
    const salvo = JSON.parse(armazenamento.getItem(chave));
    return Array.isArray(salvo) ? salvo : [];
  } catch {
    // Se o texto salvo estiver estragado, começa com a lista vazia
    return [];
  }
};

export const CarrinhoProvider = ({ children }) => {
  // Passamos uma FUNÇÃO: o React só a chama na primeira renderização
  const [itens, setItens] = useState(() => lerLista(localStorage, CHAVE));

  // RN-05: peças em que o cliente já respondeu "Não, obrigado" ao aviso do lado oposto.
  // Fica no sessionStorage: vale enquanto a aba estiver aberta (mesmo recarregando a página).
  const [ladosRecusados, setLadosRecusados] = useState(() =>
    lerLista(sessionStorage, CHAVE_RECUSADOS)
  );

  // Toda vez que os itens mudam, salva no localStorage
  useEffect(() => {
    localStorage.setItem(CHAVE, JSON.stringify(itens));
  }, [itens]);

  useEffect(() => {
    sessionStorage.setItem(CHAVE_RECUSADOS, JSON.stringify(ladosRecusados));
  }, [ladosRecusados]);

  const quantidadeDe = (id) => itens.find((item) => item.id === id)?.quantidade ?? 0;

  // Soma das quantidades (é o número que aparece no menu)
  const totalItens = itens.reduce((soma, item) => soma + item.quantidade, 0);

  // Adiciona 1 unidade (ou 1 par, no item de segurança) e devolve uma mensagem para a tela.
  const adicionar = (peca) => {
    if (!podeComprar(peca)) {
      const mensagem =
        peca.item_seguranca && peca.estoque > 0
          ? `${peca.nome} é vendido em pares e só temos ${peca.estoque} em estoque.`
          : `${peca.nome} está sem estoque.`;
      return { ok: false, mensagem };
    }

    const atual = quantidadeDe(peca.id);
    if (atual >= quantidadeMaxima(peca)) {
      return {
        ok: false,
        mensagem: `Você já tem ${atual} de ${peca.nome} no carrinho: é todo o estoque disponível.`,
      };
    }

    const nova = ajustarQuantidade(peca, atual + passoQuantidade(peca));

    if (atual === 0) {
      setItens([...itens, { id: peca.id, quantidade: nova }]);
    } else {
      setItens(itens.map((item) => (item.id === peca.id ? { ...item, quantidade: nova } : item)));
    }

    const mensagem = peca.item_seguranca
      ? `${peca.nome}: ${nova - atual} unidades adicionadas (item de segurança, vendido em pares).`
      : `${peca.nome} adicionado ao carrinho.`;
    return { ok: true, mensagem };
  };

  // Troca a quantidade de um item já aplicando as regras. Devolve a quantidade que ficou.
  const alterarQuantidade = (peca, desejada) => {
    const final = ajustarQuantidade(peca, desejada);
    setItens(itens.map((item) => (item.id === peca.id ? { ...item, quantidade: final } : item)));
    return final;
  };

  const remover = (id) => {
    setItens(itens.filter((item) => item.id !== id));
  };

  const limpar = () => {
    setItens([]);
  };

  // Confere o carrinho com as peças do banco: tira peças que foram excluídas
  // ou ficaram sem estoque, e corrige quantidades acima do estoque atual.
  // useCallback mantém a MESMA função entre renderizações, então ela pode ir
  // na lista de dependências de um useEffect sem fazê-lo rodar sem parar.
  const sincronizar = useCallback((pecas) => {
    setItens((atuais) =>
      atuais
        .filter((item) => {
          const peca = pecas.find((p) => p.id === item.id);
          return peca && podeComprar(peca);
        })
        .map((item) => {
          const peca = pecas.find((p) => p.id === item.id);
          return { ...item, quantidade: ajustarQuantidade(peca, item.quantidade) };
        })
    );
  }, []);

  const ladoRecusado = (id) => ladosRecusados.includes(id);

  const recusarLadoOposto = (id) => {
    setLadosRecusados([...ladosRecusados, id]);
  };

  return (
    <CarrinhoContext.Provider
      value={{
        itens,
        totalItens,
        quantidadeDe,
        adicionar,
        alterarQuantidade,
        remover,
        limpar,
        sincronizar,
        ladoRecusado,
        recusarLadoOposto,
      }}
    >
      {children}
    </CarrinhoContext.Provider>
  );
};
