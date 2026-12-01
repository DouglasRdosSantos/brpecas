import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarFeeds, excluirFeed } from "../database/db";
import Feed from "../components/Feed";

const Home = () => {
  const [feeds, setFeeds] = useState([]);

  const carregarFeeds = async () => {
    const dados = await listarFeeds();
    setFeeds(dados);
  };

  useEffect(() => {
    carregarFeeds();
  }, []);

  const removerFeed = async (id) => {
    if (!confirm("Deseja excluir esta publicação?")) return;
    await excluirFeed(id);
    carregarFeeds();
  };

  return (
    <div>
      <h1>Meu Feed</h1>
      <Link to="/feed/novo">Criar publicação</Link>

      {feeds.map((feed) => (
        <Feed key={feed.id} feed={feed} onExcluir={removerFeed} />
      ))}

    </div>
  );
};

export default Home;
