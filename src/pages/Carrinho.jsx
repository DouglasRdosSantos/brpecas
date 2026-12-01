import CabecalhoPagina from "../components/CabecalhoPagina";
import ItemCarrinho from "../components/ItemCarrinho";
import ResumoCarrinho from "../components/ResumoCarrinho";
import AvisoLadoOposto from "../components/AvisoLadoOposto";
import pecasExemplo from "../data/pecasExemplo";

// PÁGINA TEMPORÁRIA: só para ver os componentes do carrinho.
// Os botões apenas escrevem no console. Os números NÃO mudam ainda,
// porque a lógica do carrinho (estado + regras) fica para a próxima etapa.

// Itens de exemplo: a peça inteira + a quantidade
const itensExemplo = [
  { ...pecasExemplo[0], quantidade: 2 }, // Amortecedor dianteiro
  { ...pecasExemplo[4], quantidade: 1 }, // Farol esquerdo
];

const Carrinho = () => {
  return (
    <>
      <CabecalhoPagina titulo="Carrinho" subtitulo="Confira as peças antes de finalizar." />

      <AvisoLadoOposto
        nomePeca="Farol esquerdo"
        ladoOposto="direito"
        onAdicionar={() => console.log("Adicionar o farol direito")}
        onRecusar={() => console.log("Recusou o lado oposto")}
      />

      <div className="carrinho">
        <ul className="carrinho__lista">
          {itensExemplo.map((item) => (
            <ItemCarrinho
              key={item.id}
              item={item}
              onAumentar={() => console.log("Aumentar", item.nome)}
              onDiminuir={() => console.log("Diminuir", item.nome)}
              onAlterar={(quantidade) => console.log("Alterar", item.nome, quantidade)}
              onRemover={() => console.log("Remover", item.nome)}
            />
          ))}
        </ul>

        <ResumoCarrinho itens={itensExemplo} />
      </div>
    </>
  );
};

export default Carrinho;
