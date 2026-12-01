// Tabela que mostra em quais veículos a peça serve.
// Usamos <table> porque são dados em linhas e colunas: o leitor de tela
// consegue ler "Montadora: Fiat, Modelo: Argo..." para cada linha.
const TabelaCompatibilidade = ({ compatibilidades }) => {
  if (!compatibilidades || compatibilidades.length === 0) {
    return <p>Nenhuma compatibilidade cadastrada para esta peça.</p>;
  }

  return (
    // A <div> deixa só a tabela rolar para o lado em telas muito pequenas,
    // sem criar rolagem horizontal na página inteira.
    <div className="tabela-wrapper">
      <table className="tabela">
        <caption>Veículos compatíveis</caption>
        <thead>
          <tr>
            <th scope="col">Montadora</th>
            <th scope="col">Modelo</th>
            <th scope="col">Anos</th>
          </tr>
        </thead>
        <tbody>
          {compatibilidades.map((compat) => (
            <tr key={`${compat.montadora}-${compat.modelo}-${compat.ano_inicio}`}>
              <td>{compat.montadora}</td>
              <td>{compat.modelo}</td>
              <td>
                {compat.ano_inicio} a {compat.ano_fim}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TabelaCompatibilidade;
