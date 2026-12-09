import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

// Carrossel de banners da página inicial (RF04), com imagens e vídeo.
//
// Acessibilidade (RNF10), seguindo o modelo de carrossel da W3C (WAI-ARIA):
// - botão de pausar: quem precisa de mais tempo para ler consegue parar a rotação;
// - a rotação para sozinha com o mouse em cima ou com o foco do teclado dentro;
// - quem configurou o sistema para "reduzir movimento" já começa com ele parado;
// - os banners escondidos ficam com visibility: hidden (no CSS), então o Tab
//   e o leitor de tela só "enxergam" o banner que está na tela.

const TEMPO_POR_BANNER = 6000; // 6 segundos

const prefereMenosMovimento = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const Carrossel = ({ banners }) => {
  const [atual, setAtual] = useState(0);
  // useState(função): o React chama a função só na primeira renderização
  const [pausado, setPausado] = useState(prefereMenosMovimento);
  const [mouseDentro, setMouseDentro] = useState(false);
  const [focoDentro, setFocoDentro] = useState(false);
  const videosRef = useRef({}); // { idDoBanner: elemento <video> }

  const total = banners.length;
  const girando = !pausado && !mouseDentro && !focoDentro && total > 1;

  // % total faz a conta "dar a volta": depois do último vem o primeiro (e vice-versa)
  const irPara = (indice) => setAtual((indice + total) % total);

  // Troca de banner sozinho. "atual" está nas dependências de propósito:
  // quando o usuário troca de banner, a contagem de 6 segundos recomeça.
  useEffect(() => {
    if (!girando) return;
    const relogio = setTimeout(() => setAtual((a) => (a + 1) % total), TEMPO_POR_BANNER);
    return () => clearTimeout(relogio);
  }, [girando, atual, total]);

  // Só o vídeo do banner da tela toca; o botão Pausar também para o vídeo
  useEffect(() => {
    banners.forEach((banner, indice) => {
      const video = videosRef.current[banner.id];
      if (!video) return;
      if (indice === atual && !pausado) {
        // play() pode ser recusado pelo navegador: aí fica a imagem de capa, sem erro
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [atual, pausado, banners]);

  // O foco saiu do carrossel? relatedTarget é o elemento que recebeu o foco
  const sairFoco = (evento) => {
    if (!evento.currentTarget.contains(evento.relatedTarget)) setFocoDentro(false);
  };

  return (
    <section
      className="carrossel"
      aria-roledescription="carrossel"
      aria-label="Destaques da loja"
      onMouseEnter={() => setMouseDentro(true)}
      onMouseLeave={() => setMouseDentro(false)}
      onFocus={() => setFocoDentro(true)}
      onBlur={sairFoco}
    >
      {/* aria-live "polite": quando o usuário troca de banner, o leitor de tela lê o novo.
          Girando sozinho fica "off", senão ele seria interrompido a cada 6 segundos. */}
      <div className="carrossel__trilho" aria-live={girando ? "off" : "polite"}>
        {banners.map((banner, indice) => (
          <div
            key={banner.id}
            className={`carrossel__slide ${indice === atual ? "carrossel__slide--ativo" : ""}`}
            role="group"
            aria-roledescription="slide"
            aria-label={`${indice + 1} de ${total}`}
          >
            <div className="carrossel__texto">
              <h2>{banner.titulo}</h2>
              <p>{banner.texto}</p>
              <Link to={banner.link} className="botao botao--destaque">
                {banner.textoLink}
              </Link>
            </div>

            <div className="carrossel__midia">
              {banner.tipo === "video" ? (
                // muted + playsInline: sem isso o celular não deixa o vídeo tocar sozinho
                <video
                  ref={(elemento) => {
                    videosRef.current[banner.id] = elemento;
                  }}
                  poster={banner.capa}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-label={banner.alt}
                >
                  {banner.fontes.map((fonte) => (
                    <source key={fonte} src={fonte} type="video/mp4" />
                  ))}
                </video>
              ) : (
                <img src={banner.src} alt={banner.alt} />
              )}
            </div>
          </div>
        ))}
      </div>

      {total > 1 && (
        <div className="carrossel__barra">
          <button
            type="button"
            className="carrossel__botao"
            onClick={() => setPausado(!pausado)}
          >
            {pausado ? "▶ Continuar" : "❚❚ Pausar"}
            <span className="sr-only"> a troca automática dos banners</span>
          </button>

          <div className="carrossel__navegacao">
            <button
              type="button"
              className="carrossel__botao"
              onClick={() => irPara(atual - 1)}
              aria-label="Banner anterior"
            >
              ‹
            </button>

            {/* Um botão por banner. aria-current marca o que está na tela */}
            {banners.map((banner, indice) => (
              <button
                key={banner.id}
                type="button"
                className="carrossel__ponto"
                onClick={() => irPara(indice)}
                aria-label={`Banner ${indice + 1}: ${banner.titulo}`}
                aria-current={indice === atual ? "true" : undefined}
              />
            ))}

            <button
              type="button"
              className="carrossel__botao"
              onClick={() => irPara(atual + 1)}
              aria-label="Próximo banner"
            >
              ›
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default Carrossel;
