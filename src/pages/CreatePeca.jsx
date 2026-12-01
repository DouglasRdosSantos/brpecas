import CabecalhoPagina from "../components/CabecalhoPagina";
import FormPeca from "../components/FormPeca";

// PÁGINA TEMPORÁRIA: por enquanto só mostra a peça no console.
// Na próxima etapa, o salvarPeca vai gravar no IndexedDB.
const CreatePeca = () => {
  const salvarPeca = (peca) => {
    console.log("Peça para cadastrar:", peca);
  };

  return (
    <>
      <CabecalhoPagina titulo="Cadastrar peça" subtitulo="Preencha os dados da nova peça." />
      <FormPeca textoBotao="Cadastrar peça" onSalvar={salvarPeca} />
    </>
  );
};

export default CreatePeca;
