import { useState } from "react";
import { Link, Navigate } from "react-router";
import Avatar from "../componentes/Avatar";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import MensagemErro from "../componentes/MensagemErro";
import { salvarFotoUsuario } from "../database/usuarios";
import { useSessao } from "../context/useSessao";
import { TAMANHO_MAXIMO_ARQUIVO, reduzirFoto } from "../utils/imagem";

// Minha conta (RF04): trocar ou remover a foto que aparece no menu.
// Vale para cliente e para administrador.
const MinhaConta = () => {
  const { usuario, ehAdmin, atualizarUsuario } = useSessao();
  const [previa, setPrevia] = useState(null); // foto escolhida, ainda não salva
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Precisa estar logado (cliente ou admin)
  if (!usuario) {
    return <Navigate to="/entrar" replace state={{ de: "/conta" }} />;
  }

  const escolherArquivo = async (evento) => {
    const arquivo = evento.target.files[0];
    setErro("");
    setAviso("");
    if (!arquivo) return;

    // Confere ANTES de abrir o arquivo: tipo e tamanho
    if (!arquivo.type.startsWith("image/")) {
      setErro("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
      setErro("A imagem passa de 5 MB. Escolha uma menor.");
      return;
    }

    try {
      setPrevia(await reduzirFoto(arquivo));
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível abrir esta imagem. Tente outra.");
    }
  };

  // Salva a foto nova (ou null para remover) no banco e na sessão
  const gravar = async (foto, textoSucesso) => {
    setSalvando(true);
    setErro("");
    setAviso("");
    try {
      const resultado = await salvarFotoUsuario(usuario.id, foto);
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      atualizarUsuario({ foto }); // o menu troca a foto na hora
      setPrevia(null);
      setAviso(textoSucesso);
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível salvar. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  };

  // Para a prévia, mostramos o usuário "como se" já tivesse a foto nova
  const usuarioNaTela = previa ? { ...usuario, foto: previa } : usuario;

  return (
    <>
      <CabecalhoPagina titulo="Minha conta" subtitulo={`${usuario.nome} · ${usuario.email}`} />

      <section className="checkout__secao conta-pagina" aria-labelledby="titulo-foto">
        <h2 id="titulo-foto">Foto</h2>

        <div className="conta-pagina__foto">
          <Avatar
            usuario={usuarioNaTela}
            grande
            descricao={previa ? "Prévia da foto nova" : "Sua foto atual"}
          />
          {previa && <p className="campo__dica">Prévia: clique em Salvar para usar esta foto.</p>}
        </div>

        <div className="campo">
          <label htmlFor="foto">Escolher uma foto</label>
          <input
            id="foto"
            type="file"
            accept="image/*"
            onChange={escolherArquivo}
            aria-describedby="foto-dica"
          />
          <p id="foto-dica" className="campo__dica">
            JPG, PNG ou WebP de até 5 MB. A foto é cortada em quadrado e reduzida.
          </p>
        </div>

        {erro && <MensagemErro mensagem={erro} />}
        <p className="gerenciar__aviso" role="status">
          {aviso}
        </p>

        <div className="caixa-centro__botoes">
          <button
            type="button"
            className="botao botao--primario"
            disabled={!previa || salvando}
            onClick={() => gravar(previa, "Foto salva!")}
          >
            Salvar foto
          </button>
          {usuario.foto && !previa && (
            <button
              type="button"
              className="botao botao--perigo"
              disabled={salvando}
              onClick={() => gravar(null, "Foto removida.")}
            >
              Remover foto
            </button>
          )}
          {previa && (
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => setPrevia(null)}
            >
              Cancelar
            </button>
          )}
        </div>
      </section>

      <p>
        {ehAdmin ? (
          <Link to="/admin">Ir para o painel</Link>
        ) : (
          <>
            <Link to="/pedidos">Ver meus pedidos</Link> · <Link to="/conta/cartoes">Meus cartões</Link>
          </>
        )}
      </p>
    </>
  );
};

export default MinhaConta;
