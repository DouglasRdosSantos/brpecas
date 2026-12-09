import { Link } from "react-router";

// Logo do protótipo: o selo verde "BR" e o nome "BRPeças" ("BR" em branco, "Peças" em verde).
// O leitor de tela lê só o aria-label, e não "BR BR Peças".
const Logo = () => (
  <Link to="/" className="logo" aria-label="BRPeças, página inicial">
    <span className="logo__selo" aria-hidden="true">
      BR
    </span>
    <span className="logo__nome" aria-hidden="true">
      BR<span>Peças</span>
    </span>
  </Link>
);

export default Logo;
