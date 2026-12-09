import { useEffect, useState } from "react";
import { listarPecas } from "../database/db";
import { estaAtiva } from "../utils/regrasCarrinho";

// Hook das peças à venda: lê do IndexedDB as peças ATIVAS (as inativas, RF12, só o admin vê).
// Usado pelo Inicio e pelo Catalogo, que antes repetiam este mesmo código.
// Devolve { pecas, carregando, erro }, no mesmo estilo do useFetch ({ data, loading, error }).
const usePecasAtivas = () => {
  const [pecas, setPecas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  // Busca as peças no banco quando a página abre
  useEffect(() => {
    // Se a página fechar antes de o banco responder, não mexe mais no estado
    let ativo = true;

    listarPecas()
      .then((dados) => {
        if (ativo) setPecas(dados.filter(estaAtiva));
      })
      .catch((erro) => {
        console.error(erro);
        if (ativo) setErro("Não foi possível carregar as peças.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  return { pecas, carregando, erro };
};

export default usePecasAtivas;
