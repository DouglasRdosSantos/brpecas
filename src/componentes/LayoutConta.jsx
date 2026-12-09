import Icone from "./Icone";

// Moldura das telas de conta (entrar, criar conta, esqueci a senha), como no protótipo (Tela 3):
// à esquerda, o painel azul-marinho com o slogan e as vantagens da loja;
// à direita, o cartão branco com o formulário (children).
// admin: troca os textos do painel para a área restrita da equipe.

const VANTAGENS_CLIENTE = [
  { icone: "carro", titulo: "Chassi conferido", texto: "Equipe técnica valida antes do envio" },
  {
    icone: "caminhao",
    titulo: "Devolução por nossa conta",
    texto: "Quando a compatibilidade confirmada falhar",
  },
  { icone: "cadeado", titulo: "Dados protegidos", texto: "Senha com hash e LGPD" },
];

const VANTAGENS_ADMIN = [
  { icone: "cadeado", titulo: "Verificação em duas etapas", texto: "Código enviado por e-mail" },
  { icone: "escudo", titulo: "Bloqueio automático", texto: "Após tentativas erradas de senha" },
  { icone: "painel", titulo: "Painel da loja", texto: "Peças, pedidos, cupons e devoluções" },
];

// Disco de freio desenhado em SVG, bem apagado no fundo do painel (só enfeite)
const DiscoFundo = () => (
  <svg className="conta-layout__disco" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <circle cx="100" cy="100" r="96" />
    <circle cx="100" cy="100" r="70" />
    <circle cx="100" cy="100" r="30" />
    {[0, 60, 120, 180, 240, 300].map((angulo) => (
      <circle
        key={angulo}
        cx={100 + 48 * Math.cos((angulo * Math.PI) / 180)}
        cy={100 + 48 * Math.sin((angulo * Math.PI) / 180)}
        r="6"
      />
    ))}
  </svg>
);

const LayoutConta = ({ titulo, subtitulo, admin = false, children }) => {
  const vantagens = admin ? VANTAGENS_ADMIN : VANTAGENS_CLIENTE;

  return (
    <div className="conta-layout">
      <section className="conta-layout__painel" aria-label="Sobre a BRPeças">
        <DiscoFundo />
        <p className="conta-layout__pilula">
          {admin ? "Área restrita da equipe" : "Peças para o seu carro, sem erro"}
        </p>
        <p className="conta-layout__slogan">
          {admin ? (
            <>
              Gestão da loja,
              <br />
              com acesso seguro.
            </>
          ) : (
            <>
              A peça certa,
              <br />
              <span>já na primeira compra.</span>
            </>
          )}
        </p>
        <p className="conta-layout__texto">
          {admin
            ? "Entre com a sua conta de administrador para cuidar do catálogo e dos pedidos."
            : "Entre para finalizar suas compras e acompanhar seus pedidos."}
        </p>
        <ul className="conta-layout__vantagens">
          {vantagens.map((vantagem) => (
            <li key={vantagem.titulo}>
              <span className="conta-layout__icone">
                <Icone nome={vantagem.icone} tamanho={22} />
              </span>
              <span>
                <strong>{vantagem.titulo}</strong>
                {vantagem.texto}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="conta-layout__lado">
        <div className="bloco conta-layout__cartao">
          <h1>{titulo}</h1>
          {subtitulo && <p className="conta-layout__subtitulo">{subtitulo}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

export default LayoutConta;
