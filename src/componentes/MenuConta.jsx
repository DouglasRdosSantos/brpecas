import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import Avatar from "./Avatar";

// Área de quem está logado no menu (RF04): foto, nome e atalhos.
// É um "disclosure" (botão que mostra e esconde uma lista), o padrão mais simples
// e acessível: o botão diz se está aberto (aria-expanded) e os atalhos são links comuns.

const ATALHOS_CLIENTE = [
  { para: "/pedidos", texto: "Meus pedidos" },
  { para: "/carrinho", texto: "Carrinho" },
  { para: "/conta/cartoes", texto: "Meus cartões" },
  { para: "/conta", texto: "Minha conta e foto" },
];

const ATALHOS_ADMIN = [
  { para: "/admin", texto: "Painel" },
  { para: "/admin/pecas", texto: "Gerenciar peças" },
  { para: "/admin/pedidos", texto: "Gerenciar pedidos" },
  { para: "/admin/cupons", texto: "Cupons e vales-presente" },
  { para: "/admin/devolucoes", texto: "Devoluções e garantia" },
  { para: "/admin/administradores", texto: "Administradores" },
  { para: "/conta", texto: "Minha conta e foto" },
];

const MenuConta = ({ usuario, ehAdmin, onSair }) => {
  const [aberto, setAberto] = useState(false);
  const caixaRef = useRef(null);
  const botaoRef = useRef(null);

  // Com a lista aberta: clicar fora ou apertar Esc fecha
  useEffect(() => {
    if (!aberto) return;

    const clicarFora = (evento) => {
      if (!caixaRef.current?.contains(evento.target)) setAberto(false);
    };
    const teclar = (evento) => {
      if (evento.key === "Escape") {
        setAberto(false);
        botaoRef.current?.focus(); // devolve o foco para o botão (o teclado não se perde)
      }
    };

    document.addEventListener("pointerdown", clicarFora);
    document.addEventListener("keydown", teclar);
    // Limpeza: tira os "ouvintes" quando a lista fecha
    return () => {
      document.removeEventListener("pointerdown", clicarFora);
      document.removeEventListener("keydown", teclar);
    };
  }, [aberto]);

  const primeiroNome = usuario.nome.split(" ")[0]; // "Douglas Ribeiro" vira "Douglas"
  const atalhos = ehAdmin ? ATALHOS_ADMIN : ATALHOS_CLIENTE;

  return (
    <div className="conta" ref={caixaRef}>
      <button
        ref={botaoRef}
        type="button"
        className="conta__botao"
        aria-expanded={aberto}
        aria-controls="conta-atalhos"
        onClick={() => setAberto(!aberto)}
      >
        <Avatar usuario={usuario} />
        {/* Duas linhas, como no protótipo: "Olá, Douglas" e "Minha conta" */}
        <span className="conta__textos">
          <span className="conta__ola">Olá, {primeiroNome}</span>
          <span className="conta__acao">
            {ehAdmin ? "Administrador" : "Minha conta"} <span aria-hidden="true">▾</span>
          </span>
        </span>
        <span className="sr-only"> (atalhos da conta)</span>
      </button>

      {aberto && (
        <ul id="conta-atalhos" className="conta__atalhos">
          {atalhos.map((atalho) => (
            <li key={atalho.para}>
              <Link to={atalho.para} onClick={() => setAberto(false)}>
                {atalho.texto}
              </Link>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="conta__sair"
              onClick={() => {
                setAberto(false);
                onSair();
              }}
            >
              Sair
            </button>
          </li>
        </ul>
      )}
    </div>
  );
};

export default MenuConta;
