import { useCallback, useEffect, useState } from "react";

// Hook para buscar dados do banco (IndexedDB) quando a página abre.
// Antes, cada página repetia o mesmo bloco: useEffect, "carregando", try/catch,
// mensagem de erro e a variável "ignorar". Agora esse bloco fica só aqui.
// (É a mesma ideia do useFetch, que faz isso para uma URL da internet.)
//
// buscar: função SEM parâmetros que devolve uma Promise. Ela precisa vir de um
//   useCallback com as dependências dela, por exemplo:
//     const buscar = useCallback(() => buscarPedido(id, usuario.id), [id, usuario.id]);
//   Quando uma dependência muda (ex.: o id da URL), a busca roda de novo sozinha.
// mensagemErro: o texto que a página mostra se a busca falhar.
//
// Devolve { dados, carregando, erro, recarregar }:
// - dados: o que a busca devolveu (undefined enquanto carrega ou se deu erro)
// - carregando: true até a resposta da busca ATUAL chegar
// - erro: "" ou a mensagemErro
// - recarregar(): busca de novo (ex.: depois de salvar alguma coisa) e espera terminar
const useCarregar = (buscar, mensagemErro) => {
  // Guardamos junto QUAL busca gerou o resultado. Se a busca mudou (o id da URL mudou),
  // o resultado guardado é de outra busca: a página volta a mostrar "carregando".
  const [resultado, setResultado] = useState({ buscar: null, dados: undefined, erro: "" });

  useEffect(() => {
    // Se a página fechar (ou a busca mudar) antes de o banco responder,
    // a resposta antiga é ignorada e não aparece por cima da nova.
    let ignorar = false;

    buscar()
      .then((dados) => {
        if (!ignorar) setResultado({ buscar, dados, erro: "" });
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setResultado({ buscar, dados: undefined, erro: mensagemErro });
      });

    return () => {
      ignorar = true;
    };
  }, [buscar, mensagemErro]);

  // useCallback: a mesma função entre as renderizações (pode ir para outros useEffect)
  const recarregar = useCallback(async () => {
    const dados = await buscar();
    setResultado({ buscar, dados, erro: "" });
    return dados;
  }, [buscar]);

  const carregando = resultado.buscar !== buscar;

  return {
    dados: carregando ? undefined : resultado.dados,
    carregando,
    erro: carregando ? "" : resultado.erro,
    recarregar,
  };
};

export default useCarregar;
