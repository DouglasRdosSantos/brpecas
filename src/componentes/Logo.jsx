import { Link } from "react-router";

// Logo do protótipo: o selo verde "BR" e o nome "BRPeças" ("BR" em branco, "Peças" em verde).
// O leitor de tela lê "BRPeças, página inicial": o selo fica escondido dele (aria-hidden),
// para não ler "BR BRPeças", e o ", página inicial" só existe para o leitor (sr-only).
// O nome vem do texto do link, e não de um aria-label: assim o que se lê é o que se vê
// (RNF10, regra WCAG 2.5.3 "rótulo no nome", conferida pelo axe nos testes e2e).
const Logo = () => (
  <Link to="/" className="logo">
    <span className="logo__selo" aria-hidden="true">
      BR
    </span>
    <span className="logo__nome">
      BR<span>Peças</span>
    </span>
    <span className="sr-only">, página inicial</span>
  </Link>
);

export default Logo;
