import { listarPecas } from "../database/db";
import { estaAtiva } from "../utils/regrasCarrinho";
import useCarregar from "./useCarregar";

// Só as peças ATIVAS (as inativas, RF12, só o admin vê).
// Fica fora do hook: é sempre a mesma função, então o useCarregar busca uma vez só.
const listarPecasAtivas = async () => (await listarPecas()).filter(estaAtiva);

// Lista vazia criada UMA vez: devolver "[]" novo a cada renderização faria a página achar
// que a lista mudou (um [] nunca é igual a outro [] no JavaScript)
const NENHUMA = [];

// Hook das peças à venda, usado pelo Inicio e pelo Catalogo (que antes repetiam este código).
// Devolve { pecas, carregando, erro }, no mesmo estilo do useFetch ({ data, loading, error }).
// Enquanto carrega (ou se der erro), "pecas" é uma lista vazia: a página não precisa testar.
const usePecasAtivas = () => {
  const { dados, carregando, erro } = useCarregar(
    listarPecasAtivas,
    "Não foi possível carregar as peças."
  );
  return { pecas: dados ?? NENHUMA, carregando, erro };
};

export default usePecasAtivas;
