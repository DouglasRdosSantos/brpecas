import { useState } from "react";
import { useNavigate } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import FormPeca from "../componentes/FormPeca";
import MensagemErro from "../componentes/MensagemErro";
import { salvarPeca } from "../database/db";
import { useSessao } from "../context/useSessao";

// RF12: cadastro de uma peça nova pelo administrador (a rota usa o RotaAdmin).
// O formulário é o FormPeca, o mesmo da edição (EditPeca).
const CreatePeca = () => {
  const { usuario } = useSessao();
  const navigate = useNavigate();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  // O FormPeca já validou os campos. O banco confere de novo e também
  // o que só ele sabe (código repetido, peça do lado oposto).
  // Devolve o resultado para o FormPeca mostrar os erros nos campos.
  const cadastrar = async (peca) => {
    setSalvando(true);
    setErro("");

    try {
      const resultado = await salvarPeca(usuario.id, peca);
      if (resultado.ok) {
        // Depois de salvar, abre a página da peça nova
        navigate(`/pecas/${resultado.id}`);
        return resultado;
      }
      setSalvando(false);
      return resultado;
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível cadastrar a peça. Tente novamente.");
      setSalvando(false);
      return undefined;
    }
  };

  return (
    <>
      <CabecalhoPagina titulo="Cadastrar peça" subtitulo="Preencha os dados da nova peça." />
      {erro && <MensagemErro mensagem={erro} />}
      <FormPeca textoBotao="Cadastrar peça" onSalvar={cadastrar} salvando={salvando} />
    </>
  );
};

export default CreatePeca;
