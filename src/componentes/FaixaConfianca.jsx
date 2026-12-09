import Icone from "./Icone";

// Faixa verde-clara com as 3 garantias da loja, logo abaixo do menu (protótipo, Tela 1).
// Aparece no início e no catálogo.
const GARANTIAS = [
  { icone: "escudo", texto: "Compatibilidade confirmada pelo chassi" },
  { icone: "caminhao", texto: "Devolução por nossa conta se a peça confirmada não servir" },
  { icone: "cadeado", texto: "Pagamento seguro: cartão, Pix e boleto" },
];

const FaixaConfianca = () => (
  <aside className="faixa-confianca" aria-label="Garantias da BRPeças">
    <ul className="container faixa-confianca__lista">
      {GARANTIAS.map((garantia) => (
        <li key={garantia.texto}>
          <Icone nome={garantia.icone} tamanho={18} />
          {garantia.texto}
        </li>
      ))}
    </ul>
  </aside>
);

export default FaixaConfianca;
