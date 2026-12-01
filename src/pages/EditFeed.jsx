import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { buscarFeed, atualizarFeed } from "../database/db";

const EditFeed = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [titulo, setTitulo] = useState("");
  const [conteudo, setConteudo] = useState("");
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const carregar = async () => {
      const feed = await buscarFeed(id);
      if (feed) {
        setTitulo(feed.titulo);
        setConteudo(feed.conteudo);
      }
      setCarregando(false);
    };
    carregar();
  }, [id]);

  const salvarAlteracoes = async (e) => {
    e.preventDefault();

    if (!titulo.trim() || !conteudo.trim()) {
      alert("Preencha todos os campos.");
      return;
    }

    try {
      await atualizarFeed(id, titulo, conteudo);
      navigate(`/feed/${id}`);
    } catch (erro) {
      console.error(erro);
      alert("Não foi possível atualizar.");
    }
  };

  if (carregando) return <p>Carregando...</p>;

  return (
    <form onSubmit={salvarAlteracoes}>
      <h1>Editar publicação</h1>
      <input value={titulo} onChange={(e) => setTitulo(e.target.value)} required />
      <textarea value={conteudo} onChange={(e) => setConteudo(e.target.value)} required />
      <button type="submit">Salvar alterações</button>
    </form>
  );
};

export default EditFeed;
