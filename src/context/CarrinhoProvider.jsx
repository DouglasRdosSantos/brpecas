import { useCallback, useEffect, useState } from "react";
import { CarrinhoContext } from "./CarrinhoContext";
import { useSessao } from "./useSessao";
import { listarPecas } from "../database/db";
import { buscarCarrinhoDoUsuario, salvarCarrinhoDoUsuario } from "../database/usuarios";
import {
  ajustarQuantidade,
  passoQuantidade,
  podeComprar,
  quantidadeMaxima,
} from "../utils/regrasCarrinho";

// Onde o carrinho fica guardado (RF06):
// - VISITANTE: no localStorage do navegador (continua lá ao recarregar a página).
// - LOGADO: na conta, no banco. Ao entrar, o carrinho de visitante é juntado ao da conta.
// O carrinho guarda só { id, quantidade }. Nome, preço e estoque vêm sempre do banco,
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

// Junta o carrinho da conta com o do visitante: a mesma peça nos dois tem as quantidades somadas.
// Depois aplica as regras (estoque e pares), porque a soma pode passar do estoque.
const juntarCarrinhos = (daConta, doVisitante, pecas) => {
  const quantidades = new Map(); // id da peça -> quantidade
  [...daConta, ...doVisitante].forEach((item) => {
    quantidades.set(item.id, (quantidades.get(item.id) ?? 0) + item.quantidade);
  });

  const resultado = [];
  quantidades.forEach((quantidade, id) => {
    const peca = pecas.find((p) => p.id === id);
    if (peca && podeComprar(peca)) {
      resultado.push({ id, quantidade: ajustarQuantidade(peca, quantidade) });
    }
  });
  return resultado;
};

// Recria o carrinho sempre que alguém entra ou sai da conta.
// A "key" diferente faz o React montar um CarrinhoProvider novo, do zero:
// quem sai da conta não deixa o carrinho dele para o próximo que usar o computador.
export const CarrinhoDaSessao = ({ children }) => {
  const { usuario } = useSessao();
  const usuarioId = usuario?.id ?? null;

  return (
    <CarrinhoProvider key={usuarioId ?? "visitante"} usuarioId={usuarioId}>
      {children}
    </CarrinhoProvider>
  );
};

export const CarrinhoProvider = ({ children, usuarioId = null }) => {
  // Visitante: lê do localStorage na hora. Logado: começa vazio e busca no banco.
  const [itens, setItens] = useState(() => (usuarioId ? [] : lerLista(localStorage, CHAVE)));
  // false enquanto o carrinho da conta ainda está vindo do banco
  const [carregado, setCarregado] = useState(usuarioId === null);

  // RN-05: peças em que o cliente já respondeu "Não, obrigado" ao aviso do lado oposto.
  // Fica no sessionStorage: vale enquanto a aba estiver aberta (mesmo recarregando a página).
  const [ladosRecusados, setLadosRecusados] = useState(() =>
    lerLista(sessionStorage, CHAVE_RECUSADOS)
  );

  // Logado: busca o carrinho da conta e junta com o do visitante (se houver)
  useEffect(() => {
    if (usuarioId === null) return;
    let ignorar = false;

    const carregar = async () => {
      try {
        const [daConta, pecas] = await Promise.all([
          buscarCarrinhoDoUsuario(usuarioId),
          listarPecas(),
        ]);
        if (ignorar) return;

        const doVisitante = lerLista(localStorage, CHAVE);
        // "atuais": peças que a pessoa adicionou ENQUANTO o carrinho da conta ainda carregava.
        // Sem isso, a lista do banco chegaria depois e apagaria essas peças.
        setItens((atuais) => juntarCarrinhos(daConta, [...doVisitante, ...atuais], pecas));
        // O carrinho de visitante já foi para a conta: apaga para não somar de novo
        localStorage.removeItem(CHAVE);
      } catch (erro) {
        console.error("Não foi possível carregar o carrinho da conta.", erro);
      } finally {
        if (!ignorar) setCarregado(true);
      }
    };
    carregar();

    return () => {
      ignorar = true;
    };
  }, [usuarioId]);

  // Toda vez que os itens mudam, salva: no localStorage (visitante) ou na conta (logado).
  // Logado: só depois de carregar, senão a lista vazia do começo apagaria o carrinho salvo.
  useEffect(() => {
    if (usuarioId === null) {
      localStorage.setItem(CHAVE, JSON.stringify(itens));
    } else if (carregado) {
      salvarCarrinhoDoUsuario(usuarioId, itens).catch((erro) =>
        console.error("Não foi possível salvar o carrinho na conta.", erro)
      );
    }
  }, [itens, usuarioId, carregado]);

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

  // Confere o carrinho com as peças do banco: tira peças que foram inativadas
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
        carregado,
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
