// Caixa de erro. role="alert" faz o leitor de tela ler a mensagem na hora.
const MensagemErro = ({ mensagem }) => {
  return (
    <div className="mensagem-erro" role="alert">
      <p>
        <strong>Ops!</strong> {mensagem}
      </p>
    </div>
  );
};

export default MensagemErro;
