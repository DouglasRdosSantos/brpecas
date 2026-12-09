// Foto do usuário num círculo (RF04). Sem foto, mostra a primeira letra do nome.
// alt="" quando o nome já aparece do lado (a foto seria lida duas vezes);
// passe um "descricao" quando a foto aparecer sozinha.
const Avatar = ({ usuario, grande = false, descricao = "" }) => {
  const classe = `avatar ${grande ? "avatar--grande" : ""}`;

  if (usuario.foto) {
    return (
      <span className={classe}>
        <img src={usuario.foto} alt={descricao} />
      </span>
    );
  }

  // Com descrição, a letra vira uma "imagem" com nome para o leitor de tela;
  // sem descrição, ela é escondida dele (é só enfeite)
  const acessibilidade = descricao
    ? { role: "img", "aria-label": descricao }
    : { "aria-hidden": "true" };

  return (
    <span className={classe} {...acessibilidade}>
      {usuario.nome.charAt(0).toUpperCase()}
    </span>
  );
};

export default Avatar;
