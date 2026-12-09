import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import CabecalhoPagina from "../componentes/CabecalhoPagina";
import Carregando from "../componentes/Carregando";
import FormCupom from "../componentes/FormCupom";
import MensagemErro from "../componentes/MensagemErro";
import { listarCupons, mudarSituacaoCupom, salvarCupom } from "../database/cupons";
import { useSessao } from "../context/useSessao";
import {
  CATEGORIAS_CUPOM,
  descreverDesconto,
  situacaoCupom,
} from "../utils/cupons";
import { formatarTextoData } from "../utils/formatarData";

// RF14: gestão de cupons de desconto e vales-presente.
// A lista e o formulário ficam na mesma página: "Novo cupom" ou "Editar" abre o
// formulário no topo; ao salvar, ele fecha e a lista é atualizada.

// Cor do selo de cada situação
const CLASSE_SITUACAO = {
  Ativo: "selo--sucesso",
  Esgotado: "selo--status",
  Vencido: "selo--inativa",
  Desativado: "selo--cancelado",
};

const GerenciarCupons = () => {
  const { usuario } = useSessao();
  const [cupons, setCupons] = useState(undefined); // undefined = carregando
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");

  // null = formulário fechado; "novo" = criando; um cupom = editando esse cupom
  const [editando, setEditando] = useState(null);
  const [errosDoBanco, setErrosDoBanco] = useState({});
  const [salvando, setSalvando] = useState(false);
  const formularioRef = useRef(null);

  const recarregar = async () => setCupons(await listarCupons(usuario.id));

  useEffect(() => {
    let ignorar = false;
    listarCupons(usuario.id)
      .then((lista) => {
        if (!ignorar) setCupons(lista);
      })
      .catch((falha) => {
        console.error(falha);
        if (!ignorar) setErro("Não foi possível carregar os cupons.");
      });
    return () => {
      ignorar = true;
    };
  }, [usuario.id]);

  // Quando o formulário abre, leva o foco até ele (quem usa teclado não se perde)
  useEffect(() => {
    if (editando) formularioRef.current?.focus();
  }, [editando]);

  const abrirFormulario = (cupom) => {
    setEditando(cupom);
    setErrosDoBanco({});
    setAviso("");
    setErro("");
  };

  const salvar = async (dados) => {
    setSalvando(true);
    setErrosDoBanco({});
    try {
      const id = editando === "novo" ? null : editando.id;
      const resultado = await salvarCupom(usuario.id, dados, id);
      if (!resultado.ok) {
        setErrosDoBanco(resultado.erros);
        return;
      }
      setAviso(id ? "Cupom atualizado." : "Cupom criado.");
      setEditando(null);
      await recarregar();
    } catch (falha) {
      console.error(falha);
      setErrosDoBanco({ geral: "Não foi possível salvar. Tente de novo." });
    } finally {
      setSalvando(false);
    }
  };

  const alternarSituacao = async (cupom) => {
    const ativar = !cupom.ativo;
    if (!ativar && !window.confirm(`Desativar o código ${cupom.codigo}? Ele deixa de ser aceito.`)) {
      return;
    }
    setErro("");
    setAviso("");
    try {
      const resultado = await mudarSituacaoCupom(usuario.id, cupom.id, ativar);
      if (!resultado.ok) {
        setErro(resultado.erro);
        return;
      }
      setAviso(`${cupom.codigo} foi ${ativar ? "reativado" : "desativado"}.`);
      await recarregar();
    } catch (falha) {
      console.error(falha);
      setErro("Não foi possível mudar a situação do cupom.");
    }
  };

  if (cupons === undefined && !erro) return <Carregando />;

  return (
    <>
      <CabecalhoPagina
        titulo="Cupons e vales-presente"
        subtitulo="Crie, edite e desative códigos de desconto."
      />

      {erro && <MensagemErro mensagem={erro} />}
      <p className="gerenciar__aviso" role="status">
        {aviso}
      </p>

      {editando ? (
        // tabIndex={-1}: deixa a seção receber o foco pelo código
        <section
          className="checkout__secao"
          aria-labelledby="titulo-form-cupom"
          ref={formularioRef}
          tabIndex={-1}
        >
          <h2 id="titulo-form-cupom">
            {editando === "novo" ? "Novo cupom ou vale-presente" : `Editar ${editando.codigo}`}
          </h2>
          {/* key: trocar de cupom cria um formulário novo com os dados do outro */}
          <FormCupom
            key={editando === "novo" ? "novo" : editando.id}
            valoresIniciais={editando === "novo" ? {} : editando}
            usosAtuais={editando === "novo" ? 0 : editando.usos}
            textoBotao={editando === "novo" ? "Criar" : "Salvar alterações"}
            onSalvar={salvar}
            onCancelar={() => setEditando(null)}
            salvando={salvando}
            errosDoBanco={errosDoBanco}
          />
        </section>
      ) : (
        <p>
          <button
            type="button"
            className="botao botao--destaque"
            onClick={() => abrirFormulario("novo")}
          >
            + Novo cupom ou vale-presente
          </button>
        </p>
      )}

      {cupons?.length === 0 ? (
        <p className="grade-vazia">Nenhum cupom cadastrado.</p>
      ) : (
        <div className="tabela-wrapper">
          <table className="tabela gerenciar__tabela">
            <caption>{cupons?.length} códigos, do mais novo para o mais antigo</caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Categoria</th>
                <th scope="col">Desconto</th>
                <th scope="col">Válido até</th>
                <th scope="col">Usos</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {cupons?.map((cupom) => {
                const situacao = situacaoCupom(cupom);
                return (
                  <tr key={cupom.id}>
                    <td>
                      <strong className="pedido__rastreio">{cupom.codigo}</strong>
                    </td>
                    <td>{CATEGORIAS_CUPOM[cupom.categoria]}</td>
                    <td>{descreverDesconto(cupom)}</td>
                    <td>{formatarTextoData(cupom.validade)}</td>
                    <td>
                      {cupom.usos} de {cupom.limite_usos}
                    </td>
                    <td>
                      <span className={`selo ${CLASSE_SITUACAO[situacao]}`}>{situacao}</span>
                    </td>
                    <td>
                      <div className="gerenciar__acoes">
                        <button
                          type="button"
                          className="botao botao--secundario"
                          onClick={() => abrirFormulario(cupom)}
                        >
                          Editar<span className="sr-only"> {cupom.codigo}</span>
                        </button>
                        <button
                          type="button"
                          className={`botao ${cupom.ativo ? "botao--perigo" : "botao--secundario"}`}
                          onClick={() => alternarSituacao(cupom)}
                        >
                          {cupom.ativo ? "Desativar" : "Reativar"}
                          <span className="sr-only"> {cupom.codigo}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p>
        <Link to="/admin">Voltar ao painel</Link>
      </p>
    </>
  );
};

export default GerenciarCupons;
