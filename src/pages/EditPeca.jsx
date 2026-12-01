import { useParams } from "react-router";
import CabecalhoPagina from "../components/CabecalhoPagina";
import FormPeca from "../components/FormPeca";
import NaoEncontrada from "../components/NaoEncontrada";
import pecasExemplo from "../data/pecasExemplo";

// PÁGINA TEMPORÁRIA: busca a peça nos dados de exemplo e só mostra no console.
const EditPeca = () => {
  const { id } = useParams();
  const peca = pecasExemplo.find((item) => item.id === Number(id));

  if (!peca) {
    return <NaoEncontrada />;
  }

  const salvarPeca = (pecaAlterada) => {
    console.log("Peça para atualizar:", pecaAlterada);
  };

  return (
    <>
      <CabecalhoPagina titulo="Editar peça" subtitulo={peca.nome} />
      {/* key={peca.id}: se o id da URL mudar, o React cria um formulário novo
          com os dados da outra peça (o useState só usa o valor inicial uma vez) */}
      <FormPeca
        key={peca.id}
        valoresIniciais={peca}
        textoBotao="Salvar alterações"
        onSalvar={salvarPeca}
      />
    </>
  );
};

export default EditPeca;
