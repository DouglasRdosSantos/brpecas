import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { buscarFeed } from "../database/db";

const FeedPage = () => {
  const { id } = useParams();
  const [feed, setFeed] = useState(null);

  useEffect(() => {
    const carregarFeed = async () => {
      const dados = await buscarFeed(id);
      setFeed(dados || null);
    };
    carregarFeed();
  }, [id]);

  if (!feed) {
    return <h2>Publicação não encontrada</h2>;
  }

  return (
    <div>
      <h1>{feed.titulo}</h1>
      <p>{feed.conteudo}</p>
      <Link to="/">Voltar</Link>
    </div>
  );
};

export default FeedPage;
