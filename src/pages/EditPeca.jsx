import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import FormPeca from "../componentes/FormPeca";
import NaoEncontrada from "../componentes/NaoEncontrada";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { buscarPeca, atualizarPeca } from "../database/db";
import { useSessao } from "../context/useSessao";

const EditPeca = () => {
  const { usuario } = useSessao();
  const { id } = useParams();
  const navigate = useNavigate();
  const [peca, setPeca] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  // Busca a peça no banco para preencher o formulário
  useEffect(() => {
    let ignorar = false;

    const carregar = async () => {
      try {
        const encontrada = await buscarPeca(id);
        if (!ignorar) setPeca(encontrada ?? null);
      } catch (erro) {
        console.error(erro);
        if (!ignorar) setErro("Não foi possível carregar a peça.");
      } finally {
        if (!ignorar) setCarregando(false);
      }
    };
    carregar();

    return () => {
      ignorar = true;
    };
  }, [id]);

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
  if (!peca && erro) {
    return <MensagemErro mensagem={erro} />;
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
