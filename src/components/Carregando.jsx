// Mostrado enquanto os dados do banco ainda estão chegando.
// role="status" avisa o leitor de tela sem interromper o que ele está lendo.
const Carregando = () => {
  return (
    <div className="carregando" role="status">
      {/* A bolinha girando é só enfeite, por isso aria-hidden */}
      <span className="carregando__circulo" aria-hidden="true"></span>
      <p>Carregando...</p>
    </div>
  );
};

export default Carregando;
