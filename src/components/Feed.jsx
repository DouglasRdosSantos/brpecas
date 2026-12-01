import { Link } from "react-router-dom";

const Feed = ({ feed, onExcluir }) => {
  return (
    <div>
      <h2>{feed.titulo}</h2>
      <p>{feed.conteudo}</p>
      <Link to={`/feed/${feed.id}`}>Ver publicação</Link>
      <Link to={`/feed/${feed.id}/editar`}>Editar</Link>
      <button onClick={() => onExcluir(feed.id)}>Excluir</button>
    </div>
  );
};

export default Feed;
