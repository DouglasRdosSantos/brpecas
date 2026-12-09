import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import FormPeca from "../componentes/FormPeca";
import NaoEncontrada from "../componentes/NaoEncontrada";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { buscarPeca, atualizarPeca } from "../database/db";
import { useSessao } from "../context/useSessao";
import useCarregar from "../hooks/useCarregar";

// RF12: edição de uma peça pelo administrador (a rota usa o RotaAdmin).
// Busca a peça pelo id da URL e abre o FormPeca já preenchido (o mesmo do CreatePeca).
const EditPeca = () => {
  const { usuario } = useSessao();
  const { id } = useParams();
  const navigate = useNavigate();
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(""); // erro ao SALVAR (o formulário continua na tela)

  // Busca a peça no banco para preencher o formulário
  const buscar = useCallback(() => buscarPeca(id), [id]);
  const {
    dados: peca,
    carregando,
    erro: erroCarregar,
  } = useCarregar(buscar, "Não foi possível carregar a peça.");

  const salvarAlteracoes = async (pecaAlterada) => {
    setSalvando(true);
    setErro("");

    try {
      const resultado = await atualizarPeca(usuario.id, id, pecaAlterada);
      if (resultado.ok) {
        navigate(`/pecas/${id}`);
        return resultado;
      }
      // Recusado pelo banco (ex.: código repetido): o FormPeca mostra os erros nos campos
      setSalvando(false);
      return resultado;
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível salvar as alterações. Tente novamente.");
      setSalvando(false);
      return undefined;
    }
  };

  if (carregando) {
    return <Carregando />;
  }

  // Erro ao CARREGAR: não há formulário para mostrar
  if (erroCarregar) {
    return <MensagemErro mensagem={erroCarregar} />;
  }

  if (!peca) {
    return <NaoEncontrada />;
  }

  return (
    <>
      <CabecalhoPagina titulo="Editar peça" subtitulo={peca.nome} />
      {erro && <MensagemErro mensagem={erro} />}
      {/* key={peca.id}: se o id da URL mudar, o React cria um formulário novo
          com os dados da outra peça (o useState só usa o valor inicial uma vez) */}
      <FormPeca
        key={peca.id}
        valoresIniciais={peca}
        textoBotao="Salvar alterações"
        onSalvar={salvarAlteracoes}
        salvando={salvando}
      />
    </>
  );
};

export default EditPeca;
