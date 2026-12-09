// Foto de uma peça. Se a foto não carregar (sem internet, ou o endereço mudou),
// mostra a imagem "Foto indisponível", que fica no cache do app (PWA).
// Sem isso, apareceria o ícone de imagem quebrada do navegador.
const SEM_FOTO = "/sem-foto.svg";

const FotoPeca = ({ src, alt, ...propsDaImagem }) => {
  const trocarPelaReserva = (evento) => {
    // Confere antes de trocar: se a própria reserva falhasse, ficaria trocando sem parar
    if (!evento.currentTarget.src.endsWith(SEM_FOTO)) evento.currentTarget.src = SEM_FOTO;
  };

  return <img src={src || SEM_FOTO} alt={alt} onError={trocarPelaReserva} {...propsDaImagem} />;
};

export default FotoPeca;
