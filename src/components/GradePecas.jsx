import PecaCard from "./PecaCard";

// Grade (lista) de cartões. O onExcluir é opcional e só é repassado ao PecaCard.
const GradePecas = ({ pecas, onExcluir }) => {
  if (pecas.length === 0) {
    // role="status" faz o leitor de tela avisar quando a busca não encontra nada
    return (
      <p className="grade-vazia" role="status">
        Nenhuma peça encontrada
      </p>
    );
  }

  return (
    <div className="grade">
      {/* A key precisa ser única e fixa; o id da peça é perfeito para isso */}
      {pecas.map((peca) => (
        <PecaCard key={peca.id} peca={peca} onExcluir={onExcluir} />
      ))}
    </div>
  );
};

export default GradePecas;
