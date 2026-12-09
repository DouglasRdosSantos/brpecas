// Banners do carrossel da página inicial (RF04).
// Cada banner tem um texto (título, frase e botão) e uma mídia: imagem ou vídeo.
// O texto fica no HTML, e não dentro da imagem: assim o leitor de tela consegue ler,
// o texto não fica borrado em telas grandes e dá para trocar sem editar a imagem.
// "alt" descreve a ilustração (RNF10); o texto do banner já é lido separadamente.

const banners = [
  {
    id: "chassi",
    titulo: "Compatibilidade confirmada pelo chassi",
    texto:
      "Informe o chassi na compra: nossa equipe confere se a peça serve. Se não servir, o frete de devolução é por nossa conta.",
    link: "/termos",
    textoLink: "Saiba como funciona",
    tipo: "imagem",
    src: "/banners/chassi.svg",
    alt: "Ilustração de um carro com o número do chassi sendo conferido por uma lupa",
  },
  {
    id: "pares",
    titulo: "Itens de segurança vendidos em pares",
    texto:
      "Amortecedores e discos de freio trocados sempre dos dois lados: mais segurança e frenagem equilibrada.",
    link: "/catalogo?categoria=Freios",
    textoLink: "Ver peças de freio",
    tipo: "imagem",
    src: "/banners/pares.svg",
    alt: "Ilustração de dois discos de freio lado a lado",
  },
  {
    id: "video",
    titulo: "Veja a BR Peças em ação",
    texto: "Suspensão, freios e motor: peças de qualidade para manter o seu carro rodando com segurança.",
    link: "/catalogo?categoria=Suspensão",
    textoLink: "Ver peças de suspensão",
    tipo: "video",
    // Vídeo "Mechanic working in the bottom of a car" (Mixkit, id 13260), de uso
    // livre pela Mixkit License: https://mixkit.co/license/#videoFree
    // Fica na própria loja (public/banners) para não depender de outro site.
    fontes: ["/banners/video-loja.mp4"],
    // Primeiro quadro do vídeo: aparece antes de ele carregar e sem internet
    capa: "/banners/video-capa.jpg",
    alt: "Vídeo sem som de um mecânico trabalhando na suspensão de um carro no elevador da oficina",
  },
  {
    id: "pagamento",
    titulo: "Pague do seu jeito",
    texto: "Cartão de crédito em até 6x, Pix, boleto ou carteira digital.",
    link: "/catalogo",
    textoLink: "Começar a comprar",
    tipo: "imagem",
    src: "/banners/pagamento.svg",
    alt: "Ilustração de um cartão de crédito, um celular com QR code e um boleto",
  },
];

export default banners;
