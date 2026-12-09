import { useCallback, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import CamposCartao, { CartoesDeTeste } from "../componentes/CamposCartao";
import CampoTexto from "../componentes/CampoTexto";
import CartaoSalvo from "../componentes/CartaoSalvo";
import Carregando from "../componentes/Carregando";
import MensagemErro from "../componentes/MensagemErro";
import { alterarCartao, cadastrarCartao, listarCartoes, removerCartao } from "../database/cartoes";
import { useSessao } from "../context/useSessao";
import useCarregar from "../hooks/useCarregar";
import { APELIDO_MAXIMO, MAX_CARTOES, validarApelido, validarDadosCartao } from "../utils/cartao";

const VAZIO = { numero: "", nome: "", validade: "", cvv: "", apelido: "" };
const CAMPOS = ["numero", "nome", "validade", "cvv", "apelido"];

// Meus cartões (RF10): lista, edição do apelido e da validade, remoção e cadastro.
// A rota já garante que é um cliente logado (RotaCliente).
const MeusCartoes = () => {
  const { usuario } = useSessao();
  const [aviso, setAviso] = useState("");

  const buscar = useCallback(() => listarCartoes(usuario.id), [usuario.id]);
  const {
    dados: cartoes,
    carregando,
    erro: erroLista,
    recarregar,
  } = useCarregar(buscar, "Não foi possível carregar os seus cartões. Recarregue a página.");

  // Cadastro de cartão novo
  const [adicionando, setAdicionando] = useState(false);
  const [dados, setDados] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erroCadastro, setErroCadastro] = useState("");
  const [salvando, setSalvando] = useState(false);

  // O CartaoSalvo espera sempre { ok, erro }: se o banco falhar, devolvemos um erro
  // em vez de deixar a exceção subir (senão o botão do cartão ficaria travado em "salvando")
  const ERRO_GRAVAR = { ok: false, erro: "Não foi possível salvar. Tente de novo." };

  const alterar = async (cartaoId, form) => {
    setAviso("");
    try {
      const resultado = await alterarCartao(usuario.id, cartaoId, form);
      if (resultado.ok) {
        await recarregar();
        setAviso("Cartão atualizado.");
      }
      return resultado;
    } catch (falha) {
      console.error(falha);
      return ERRO_GRAVAR;
    }
  };

  const remover = async (cartaoId) => {
    setAviso("");
    try {
      const resultado = await removerCartao(usuario.id, cartaoId);
      if (resultado.ok) {
        await recarregar();
        setAviso("Cartão removido.");
        // O item sumiu: o foco vai para o título da lista, para não se perder
        document.getElementById("titulo-cartoes")?.focus();
      }
      return resultado;
    } catch (falha) {
      console.error(falha);
      return ERRO_GRAVAR;
    }
  };

  const alterarCampo = (campo, valor) => setDados((atual) => ({ ...atual, [campo]: valor }));

  const abrirCadastro = () => {
    setAdicionando(true);
    setAviso("");
    // Espera a próxima pintura da tela, quando o formulário já existe
    requestAnimationFrame(() => document.getElementById("novo-numero")?.focus());
  };

  const fecharCadastro = () => {
    setAdicionando(false);
    setDados(VAZIO);
    setErros({});
    setErroCadastro("");
  };

  const cadastrar = async (evento) => {
    evento.preventDefault();
    if (salvando) return;

    const novos = validarDadosCartao(dados);
    if (validarApelido(dados.apelido)) novos.apelido = validarApelido(dados.apelido);
    setErros(novos);
    setErroCadastro("");
    if (Object.keys(novos).length > 0) {
      const primeiro = CAMPOS.find((campo) => novos[campo]);
      document.getElementById(`novo-${primeiro}`)?.focus();
      return;
    }

    setSalvando(true);
    try {
      const resultado = await cadastrarCartao(usuario.id, dados);
      if (!resultado.ok) {
        setErroCadastro(resultado.erro);
        alterarCampo("cvv", ""); // o CVV é apagado sempre que algo dá errado
        return;
      }
      await recarregar();
      fecharCadastro();
      setAviso(`Cartão "${resultado.cartao.apelido}" salvo.`);
    } catch (falha) {
      console.error(falha);
      setErroCadastro("Algo deu errado e o cartão não foi salvo. Tente de novo.");
    } finally {
      setSalvando(false);
    }
  };

  if (erroLista) return <MensagemErro mensagem={erroLista} />;
  if (carregando) return <Carregando />;

  const cheio = cartoes.length >= MAX_CARTOES;

  return (
    <>
      <CabecalhoPagina titulo="Meus cartões" subtitulo="Cartões salvos para pagar mais rápido." />

      <section className="checkout__secao" aria-labelledby="titulo-cartoes">
        {/* tabIndex -1: o título pode receber o foco pelo código (depois de remover um cartão) */}
        <h2 id="titulo-cartoes" tabIndex={-1}>
          Cartões salvos ({cartoes.length} de {MAX_CARTOES})
        </h2>

        <p className="gerenciar__aviso" role="status">
          {aviso}
        </p>

        {cartoes.length === 0 ? (
          <p>Você ainda não tem cartões salvos. Salve um aqui ou na hora de pagar um pedido.</p>
        ) : (
          <ul className="cartoes-salvos">
            {cartoes.map((cartao) => (
              <CartaoSalvo key={cartao.id} cartao={cartao} onAlterar={alterar} onRemover={remover} />
            ))}
          </ul>
        )}

        <p className="campo__dica">
          Por segurança, a BR Peças guarda só um código do gateway de pagamento (token), o apelido, a
          bandeira, a validade e os 4 últimos números. Nunca o número completo nem o código de segurança.
        </p>
      </section>

      <section className="checkout__secao" aria-labelledby="titulo-novo-cartao">
        <h2 id="titulo-novo-cartao">Adicionar cartão</h2>

        {cheio && <p>Você chegou ao limite de {MAX_CARTOES} cartões. Remova um para salvar outro.</p>}

        {!cheio && !adicionando && (
          <button type="button" className="botao botao--primario" onClick={abrirCadastro}>
            Adicionar um cartão
          </button>
        )}

        {!cheio && adicionando && (
          <form className="form-pagamento" onSubmit={cadastrar} noValidate aria-labelledby="titulo-novo-cartao">
            <p className="campo__dica">Nada é cobrado: o cartão só fica guardado para as próximas compras.</p>
            <CamposCartao prefixo="novo" dados={dados} alterar={alterarCampo} erros={erros} />
            <CampoTexto
              id="novo-apelido"
              rotulo="Apelido (opcional)"
              maxLength={APELIDO_MAXIMO}
              placeholder="Ex.: Cartão da oficina"
              value={dados.apelido}
              onChange={(e) => alterarCampo("apelido", e.target.value)}
              dica="Sem apelido, usamos a bandeira e o final do cartão."
              erro={erros.apelido}
            />

            {erroCadastro && <MensagemErro mensagem={erroCadastro} />}

            <div className="caixa-centro__botoes">
              <button type="submit" className="botao botao--destaque" disabled={salvando}>
                {salvando ? "Salvando no gateway..." : "Salvar cartão"}
              </button>
              <button type="button" className="botao botao--secundario" onClick={fecharCadastro}>
                Cancelar
              </button>
            </div>

            <CartoesDeTeste />
          </form>
        )}
      </section>

      <p>
        <Link to="/conta">Voltar para Minha conta</Link>
      </p>
    </>
  );
};

export default MeusCartoes;
