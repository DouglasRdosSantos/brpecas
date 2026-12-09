import { useState } from "react";
import { categorias } from "../dados/categorias";
import { validarPeca } from "../utils/validarPeca";

// Valores de um formulário vazio (usado na página de cadastrar).
const VALORES_VAZIOS = {
  codigo: "",
  nome: "",
  descricao: "",
  preco: "",
  estoque: "",
  categoria: "",
  marca: "",
  foto: "",
  lado: "",
  par_lado_id: "",
  item_seguranca: false,
  garantia_meses: "",
  compatibilidades: [],
};

// Junta os valores vazios com os valores recebidos (na edição, a peça já existente).
// O <select> e o <input> não aceitam null como valor, então trocamos null por "".
// O operador ?? quer dizer: "se for null ou undefined, use o valor da direita".
const prepararValores = (valores) => {
  return {
    ...VALORES_VAZIOS,
    ...valores,
    lado: valores.lado ?? "",
    par_lado_id: valores.par_lado_id ?? "",
  };
};

// Pequeno componente para mostrar a mensagem de erro de um campo.
const Erro = ({ id, texto }) => {
  if (!texto) return null;
  return (
    <p id={id} className="campo__erro">
      {texto}
    </p>
  );
};

// Formulário usado nas páginas de CADASTRAR e de EDITAR peça.
// Ele não salva nada sozinho: só valida e entrega a peça pronta no onSalvar.
// "salvando" vem da página: enquanto o banco grava, o botão fica travado (evita clique duplo).
const FormPeca = ({ valoresIniciais = {}, textoBotao = "Salvar", onSalvar, salvando = false }) => {
  const [peca, setPeca] = useState(prepararValores(valoresIniciais));
  const [erros, setErros] = useState({});

  // Uma função para todos os campos simples. Checkbox usa "checked" em vez de "value".
  const alterarCampo = (evento) => {
    const { name, value, type, checked } = evento.target;
    setPeca({ ...peca, [name]: type === "checkbox" ? checked : value });
  };

  // ---------- Compatibilidades (lista de veículos) ----------

  const adicionarCompatibilidade = () => {
    const novaLinha = { montadora: "", modelo: "", ano_inicio: "", ano_fim: "" };
    setPeca({ ...peca, compatibilidades: [...peca.compatibilidades, novaLinha] });
  };

  const alterarCompatibilidade = (indice, campo, valor) => {
    // Cria uma lista nova, trocando só a linha que foi alterada
    const novaLista = peca.compatibilidades.map((compat, i) =>
      i === indice ? { ...compat, [campo]: valor } : compat
    );
    setPeca({ ...peca, compatibilidades: novaLista });
  };

  const removerCompatibilidade = (indice) => {
    const novaLista = peca.compatibilidades.filter((_, i) => i !== indice);
    setPeca({ ...peca, compatibilidades: novaLista });
  };

  // ---------- Validação ----------

  // Converte os textos dos inputs para o formato que vai para o banco.
  // Campo vazio vira NaN (e não 0, que é o que Number("") daria): assim
  // "estoque vazio" é recusado em vez de virar "estoque zero".
  const paraNumero = (texto) => (String(texto).trim() === "" ? NaN : Number(texto));

  const converter = () => ({
    ...peca,
    codigo: peca.codigo.trim(),
    nome: peca.nome.trim(),
    marca: peca.marca.trim(),
    preco: paraNumero(peca.preco),
    estoque: paraNumero(peca.estoque),
    garantia_meses: paraNumero(peca.garantia_meses),
    lado: peca.lado === "" ? null : peca.lado,
    par_lado_id: peca.lado === "" || peca.par_lado_id === "" ? null : Number(peca.par_lado_id),
    compatibilidades: peca.compatibilidades.map((compat) => ({
      ...compat,
      ano_inicio: Number(compat.ano_inicio),
      ano_fim: Number(compat.ano_fim),
    })),
  });

  // Leva o foco para o primeiro campo com erro (quem usa teclado ou leitor de tela chega lá)
  const focarPrimeiroErro = (listaDeErros) => {
    const primeiro = Object.keys(listaDeErros).find((campo) => campo !== "geral");
    if (primeiro) document.querySelector(`.form-peca [name="${primeiro}"]`)?.focus();
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    if (salvando) return;

    // As mesmas regras que o banco usa (utils/validarPeca.js)
    const pecaConvertida = converter();
    const novosErros = validarPeca(pecaConvertida);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      focarPrimeiroErro(novosErros);
      return;
    }

    // O banco confere o que só ele sabe: código repetido e a peça do lado oposto.
    // Se ele recusar, os erros voltam para os campos do formulário.
    const resultado = await onSalvar(pecaConvertida);
    if (resultado?.erros) {
      setErros(resultado.erros);
      focarPrimeiroErro(resultado.erros);
    }
  };

  // Atalho para não repetir as props de acessibilidade em todo campo com erro
  const propsDeErro = (campo) => ({
    "aria-invalid": erros[campo] ? true : undefined,
    "aria-describedby": erros[campo] ? `erro-${campo}` : undefined,
  });

  const temErros = Object.keys(erros).length > 0;

  return (
    // noValidate desliga os balões de erro do navegador: usamos as nossas mensagens,
    // que aparecem iguais em todos os navegadores e em português.
    <form className="form-peca" onSubmit={enviar} noValidate>
      {temErros && (
        <p className="form-peca__alerta" role="alert">
          {erros.geral ?? "Corrija os campos destacados antes de salvar."}
        </p>
      )}

      {/* O atributo "required" nos campos também avisa o leitor de tela que são obrigatórios */}
      <p className="form-peca__dica">Campos com * são obrigatórios.</p>

      <div className="form-peca__grade">
        <div className="campo">
          <label htmlFor="peca-nome">Nome *</label>
          <input
            id="peca-nome"
            name="nome"
            type="text"
            required
            value={peca.nome}
            onChange={alterarCampo}
            {...propsDeErro("nome")}
          />
          <Erro id="erro-nome" texto={erros.nome} />
        </div>

        <div className="campo">
          <label htmlFor="peca-codigo">Código *</label>
          <input
            id="peca-codigo"
            name="codigo"
            type="text"
            required
            placeholder="Ex.: AMT-1020"
            value={peca.codigo}
            onChange={alterarCampo}
            {...propsDeErro("codigo")}
          />
          <Erro id="erro-codigo" texto={erros.codigo} />
        </div>

        <div className="campo">
          <label htmlFor="peca-categoria">Categoria *</label>
          <select
            id="peca-categoria"
            name="categoria"
            required
            value={peca.categoria}
            onChange={alterarCampo}
            {...propsDeErro("categoria")}
          >
            <option value="">Selecione</option>
            {categorias.map((categoria) => (
              <option key={categoria} value={categoria}>
                {categoria}
              </option>
            ))}
          </select>
          <Erro id="erro-categoria" texto={erros.categoria} />
        </div>

        <div className="campo">
          <label htmlFor="peca-marca">Marca *</label>
          <input
            id="peca-marca"
            name="marca"
            type="text"
            required
            value={peca.marca}
            onChange={alterarCampo}
            {...propsDeErro("marca")}
          />
          <Erro id="erro-marca" texto={erros.marca} />
        </div>

        <div className="campo">
          <label htmlFor="peca-preco">Preço (R$) *</label>
          <input
            id="peca-preco"
            name="preco"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            required
            value={peca.preco}
            onChange={alterarCampo}
            {...propsDeErro("preco")}
          />
          <Erro id="erro-preco" texto={erros.preco} />
        </div>

        <div className="campo">
          <label htmlFor="peca-estoque">Estoque *</label>
          <input
            id="peca-estoque"
            name="estoque"
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            required
            value={peca.estoque}
            onChange={alterarCampo}
            {...propsDeErro("estoque")}
          />
          <Erro id="erro-estoque" texto={erros.estoque} />
        </div>

        <div className="campo">
          <label htmlFor="peca-garantia">Garantia (meses) *</label>
          <input
            id="peca-garantia"
            name="garantia_meses"
            type="number"
            min="3"
            max="12"
            step="1"
            inputMode="numeric"
            required
            value={peca.garantia_meses}
            onChange={alterarCampo}
            {...propsDeErro("garantia_meses")}
          />
          <Erro id="erro-garantia_meses" texto={erros.garantia_meses} />
        </div>

        <div className="campo">
          <label htmlFor="peca-foto">Endereço da foto (URL)</label>
          <input
            id="peca-foto"
            name="foto"
            type="url"
            placeholder="https://..."
            value={peca.foto}
            onChange={alterarCampo}
          />
        </div>

        <div className="campo">
          <label htmlFor="peca-lado">Lado</label>
          <select id="peca-lado" name="lado" value={peca.lado} onChange={alterarCampo}>
            <option value="">Não se aplica</option>
            <option value="esquerdo">Esquerdo</option>
            <option value="direito">Direito</option>
          </select>
        </div>

        {/* O campo do par só faz sentido se a peça tiver lado (RN-05) */}
        {peca.lado !== "" && (
          <div className="campo">
            <label htmlFor="peca-par">ID da peça do lado oposto</label>
            <input
              id="peca-par"
              name="par_lado_id"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={peca.par_lado_id}
              onChange={alterarCampo}
              aria-describedby={erros.par_lado_id ? "erro-par_lado_id" : "dica-par"}
              aria-invalid={erros.par_lado_id ? true : undefined}
            />
            <p id="dica-par" className="campo__dica">
              A outra peça é ligada a esta automaticamente (o par vale nos dois sentidos).
            </p>
            <Erro id="erro-par_lado_id" texto={erros.par_lado_id} />
          </div>
        )}

        <div className="campo campo--inteiro">
          <label htmlFor="peca-descricao">Descrição</label>
          <textarea
            id="peca-descricao"
            name="descricao"
            rows="4"
            value={peca.descricao}
            onChange={alterarCampo}
          />
        </div>

        <div className="campo campo--inteiro campo--checkbox">
          <input
            id="peca-seguranca"
            name="item_seguranca"
            type="checkbox"
            checked={peca.item_seguranca}
            onChange={alterarCampo}
          />
          <label htmlFor="peca-seguranca">Item de segurança (vende somente em pares)</label>
        </div>
      </div>

      {/* ---------- Lista de veículos compatíveis ---------- */}
      <fieldset className="form-peca__compat">
        <legend>Veículos compatíveis</legend>

        {peca.compatibilidades.length === 0 && <p>Nenhum veículo adicionado.</p>}

        {peca.compatibilidades.map((compat, indice) => (
          // Aqui usamos o índice como key porque as linhas novas ainda não têm id
          <fieldset key={indice} className="compat-linha">
            <legend>Veículo {indice + 1}</legend>

            <div className="campo">
              <label htmlFor={`compat-montadora-${indice}`}>Montadora</label>
              <input
                id={`compat-montadora-${indice}`}
                type="text"
                value={compat.montadora}
                onChange={(e) => alterarCompatibilidade(indice, "montadora", e.target.value)}
              />
            </div>

            <div className="campo">
              <label htmlFor={`compat-modelo-${indice}`}>Modelo</label>
              <input
                id={`compat-modelo-${indice}`}
                type="text"
                value={compat.modelo}
                onChange={(e) => alterarCompatibilidade(indice, "modelo", e.target.value)}
              />
            </div>

            <div className="campo">
              <label htmlFor={`compat-inicio-${indice}`}>Ano inicial</label>
              <input
                id={`compat-inicio-${indice}`}
                type="number"
                inputMode="numeric"
                value={compat.ano_inicio}
                onChange={(e) => alterarCompatibilidade(indice, "ano_inicio", e.target.value)}
              />
            </div>

            <div className="campo">
              <label htmlFor={`compat-fim-${indice}`}>Ano final</label>
              <input
                id={`compat-fim-${indice}`}
                type="number"
                inputMode="numeric"
                value={compat.ano_fim}
                onChange={(e) => alterarCompatibilidade(indice, "ano_fim", e.target.value)}
              />
            </div>

            <button
              type="button"
              className="botao botao--perigo"
              onClick={() => removerCompatibilidade(indice)}
            >
              Remover<span className="sr-only"> veículo {indice + 1}</span>
            </button>
          </fieldset>
        ))}

        {/* type="button" para este botão NÃO enviar o formulário */}
        <button type="button" className="botao botao--secundario" onClick={adicionarCompatibilidade}>
          + Adicionar veículo
        </button>
      </fieldset>

      <button type="submit" className="botao botao--destaque form-peca__enviar" disabled={salvando}>
        {salvando ? "Salvando..." : textoBotao}
      </button>
    </form>
  );
};

export default FormPeca;
