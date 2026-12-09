import PecaCard from "./PecaCard";

// Grade (lista) de cartões. O onAdicionar, o editavel e o compativel são opcionais
// e só são repassados ao PecaCard.
const GradePecas = ({ pecas, onAdicionar, editavel = false, compativel = false }) => {
  if (pecas.length === 0) {
    // role="status" faz o leitor de tela avisar quando a busca não encontra nada
    return (
      <p className="grade-vazia" role="status">
        Nenhuma peça encontrada. Tente outra busca ou limpe os filtros.
      </p>
    );
  }

  return (
    <div className="grade">
      {/* A key precisa ser única e fixa; o id da peça é perfeito para isso */}
      {pecas.map((peca) => (
        <PecaCard
          key={peca.id}
          peca={peca}
          onAdicionar={onAdicionar}
          editavel={editavel}
          compativel={compativel}
        />
      ))}
    </div>
  );
};

export default GradePecas;
