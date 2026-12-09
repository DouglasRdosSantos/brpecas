import { useState } from "react";
import CampoTexto from "./CampoTexto";
import { buscarCep } from "../utils/viacep";
import { UFS, somenteDigitos, validarCEP } from "../utils/validacoes";

const VAZIO = {
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

const validar = (endereco) => {
  const erros = {};
  if (!validarCEP(endereco.cep)) erros.cep = "Informe o CEP com 8 números.";
  if (endereco.logradouro.trim() === "") erros.logradouro = "Informe a rua.";
  if (endereco.numero.trim() === "") erros.numero = 'Informe o número (ou "S/N").';
  if (endereco.bairro.trim() === "") erros.bairro = "Informe o bairro.";
  if (endereco.cidade.trim() === "") erros.cidade = "Informe a cidade.";
  if (!UFS.includes(endereco.uf)) erros.uf = "Escolha o estado.";
  return erros;
};

// Formulário de endereço novo. Ao digitar o 8º número do CEP,
// busca a rua, o bairro, a cidade e o estado no ViaCEP.
// Ele não salva nada sozinho: entrega o endereço pronto no onSalvar.
const FormEndereco = ({ onSalvar, onCancelar }) => {
  const [endereco, setEndereco] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [statusCep, setStatusCep] = useState("");
  const [salvando, setSalvando] = useState(false);

  const alterarCampo = (evento) => {
    const { name, value } = evento.target;
    setEndereco({ ...endereco, [name]: value });
  };

  const alterarCep = async (evento) => {
    const valor = evento.target.value;
    setEndereco({ ...endereco, cep: valor });

    const digitos = somenteDigitos(valor);
    if (digitos.length !== 8) return;

    setStatusCep("Buscando o endereço...");
    try {
      const encontrado = await buscarCep(digitos);
      if (!encontrado) {
        setStatusCep("CEP não encontrado. Confira os números ou preencha o endereço.");
        return;
      }
      // "atual =>": usa a versão mais nova do endereço, porque a pessoa
      // pode ter digitado outros campos enquanto o ViaCEP respondia.
      // Campo que veio vazio (CEP de cidade pequena não tem rua) não apaga o que já foi digitado.
      setEndereco((atual) => ({
        ...atual,
        logradouro: encontrado.logradouro || atual.logradouro,
        bairro: encontrado.bairro || atual.bairro,
        cidade: encontrado.cidade || atual.cidade,
        uf: encontrado.uf || atual.uf,
      }));
      setStatusCep("Endereço encontrado. Confira e preencha o número.");
    } catch (erro) {
      console.warn("ViaCEP indisponível:", erro);
      setStatusCep("Não foi possível buscar o CEP agora. Preencha o endereço.");
    }
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    const novosErros = validar(endereco);
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      const primeiro = Object.keys(VAZIO).find((campo) => novosErros[campo]);
      document.getElementById(`end-${primeiro}`)?.focus();
      return;
    }

    setSalvando(true);
    await onSalvar({
      cep: somenteDigitos(endereco.cep),
      logradouro: endereco.logradouro.trim(),
      numero: endereco.numero.trim(),
      complemento: endereco.complemento.trim(),
      bairro: endereco.bairro.trim(),
      cidade: endereco.cidade.trim(),
      uf: endereco.uf,
    });
    setSalvando(false);
  };

  return (
    // Um <form> dentro da página de checkout, separado do botão "Confirmar pedido"
    <form className="form-endereco" onSubmit={enviar} noValidate aria-label="Novo endereço">
      <div className="form-endereco__cep">
        <CampoTexto
          id="end-cep"
          rotulo="CEP"
          name="cep"
          inputMode="numeric"
          autoComplete="postal-code"
          placeholder="00000-000"
          value={endereco.cep}
          onChange={alterarCep}
          erro={erros.cep}
        />
        <p className="campo__dica" role="status">
          {statusCep}
        </p>
      </div>

      <div className="form-endereco__grade">
        <div className="form-endereco__largo">
          <CampoTexto
            id="end-logradouro"
            rotulo="Rua / Avenida"
            name="logradouro"
            autoComplete="address-line1"
            value={endereco.logradouro}
            onChange={alterarCampo}
            erro={erros.logradouro}
          />
        </div>
        <CampoTexto
          id="end-numero"
          rotulo="Número"
          name="numero"
          value={endereco.numero}
          onChange={alterarCampo}
          erro={erros.numero}
        />
        <CampoTexto
          id="end-complemento"
          rotulo="Complemento (opcional)"
          name="complemento"
          autoComplete="address-line2"
          value={endereco.complemento}
          onChange={alterarCampo}
        />
        <CampoTexto
          id="end-bairro"
          rotulo="Bairro"
          name="bairro"
          value={endereco.bairro}
          onChange={alterarCampo}
          erro={erros.bairro}
        />
        <CampoTexto
          id="end-cidade"
          rotulo="Cidade"
          name="cidade"
          autoComplete="address-level2"
          value={endereco.cidade}
          onChange={alterarCampo}
          erro={erros.cidade}
        />
        <div className="campo">
          <label htmlFor="end-uf">Estado</label>
          <select
            id="end-uf"
            name="uf"
            autoComplete="address-level1"
            value={endereco.uf}
            onChange={alterarCampo}
            aria-invalid={erros.uf ? true : undefined}
            aria-describedby={erros.uf ? "end-uf-erro" : undefined}
          >
            <option value="">Selecione</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          {erros.uf && (
            <p id="end-uf-erro" className="campo__erro">
              {erros.uf}
            </p>
          )}
        </div>
      </div>

      <div className="caixa-centro__botoes">
        <button type="submit" className="botao botao--primario" disabled={salvando}>
          {salvando ? "Salvando..." : "Usar este endereço"}
        </button>
        {onCancelar && (
          <button type="button" className="botao botao--secundario" onClick={onCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
};

export default FormEndereco;
