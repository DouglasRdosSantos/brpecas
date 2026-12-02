import { useState } from "react";
import { useNavigate } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import FormPeca from "../components/FormPeca";
import MensagemErro from "../components/MensagemErro";
import { salvarPeca } from "../database/db";

const CreatePeca = () => {
  const navigate = useNavigate();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  // O FormPeca já validou os campos; aqui só gravamos no banco
  const cadastrar = async (peca) => {
    setSalvando(true);
    setErro("");

    try {
      const novoId = await salvarPeca(peca);
      // Depois de salvar, abre a página da peça nova
      navigate(`/pecas/${novoId}`);
    } catch (erro) {
      console.error(erro);
      setErro("Não foi possível cadastrar a peça. Tente novamente.");
      setSalvando(false);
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
