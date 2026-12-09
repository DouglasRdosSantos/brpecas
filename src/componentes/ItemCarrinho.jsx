import { useState } from "react";
import { Link } from "react-router";
import FotoPeca from "./FotoPeca";
import Icone from "./Icone";
import { formatarPreco } from "../utils/formatarPreco";
import {
  ajustarQuantidade,
  motivoAjuste,
  passoQuantidade,
  quantidadeMaxima,
} from "../utils/regrasCarrinho";

// Uma linha do carrinho (protótipo, Tela 4).
// "item" é a peça com um campo a mais: { ...peca, quantidade }.
// onAlterar(quantidade) troca a quantidade e devolve a quantidade que ficou valendo.
const ItemCarrinho = ({ item, onAlterar, onRemover }) => {
  // Texto do campo enquanto o cliente digita. null = não está digitando,
  // e o campo mostra a quantidade do carrinho.
  const [texto, setTexto] = useState(null);
  // Explicação quando a quantidade digitada precisou ser ajustada
  const [dica, setDica] = useState("");

  const passo = passoQuantidade(item);
  const maxima = quantidadeMaxima(item);
  const subtotal = item.preco * item.quantidade;
  const idQuantidade = `quantidade-${item.id}`;
  const idDica = `dica-${item.id}`;
  const idMaximo = `maximo-${item.id}`;

  const mudarQuantidade = (desejada) => {
    const final = onAlterar(desejada);
    setDica(motivoAjuste(item, desejada, final));
  };

  // Enquanto digita: se o número já é válido, atualiza na hora (o subtotal muda junto).
  // Se não é válido (ex.: 3 num item vendido em pares), espera o cliente sair do campo,
  // porque ele pode estar no meio da digitação (quer 30 e digitou só o 3).
  const digitar = (evento) => {
    const valor = evento.target.value;
    setTexto(valor);

    if (valor !== "" && ajustarQuantidade(item, valor) === Number(valor)) {
      onAlterar(Number(valor));
      setDica("");
    }
  };

  // Ao sair do campo (ou apertar Enter), aplica as regras no que foi digitado
  const confirmarDigitacao = () => {
    if (texto === null) return;
    mudarQuantidade(texto);
    setTexto(null);
  };

  return (
    <li className="item-carrinho">
      <FotoPeca className="item-carrinho__foto" src={item.foto} alt="" />

      <div className="item-carrinho__info">
        <p className="card__marca">{item.marca}</p>
        <h2 className="item-carrinho__nome">
          <Link to={`/pecas/${item.id}`}>{item.nome}</Link>
        </h2>
        <p className="item-carrinho__sub">
          Cód. {item.codigo} · {item.categoria}
        </p>
        {/* RN-03 e RN-05: as regras da peça, com os selos do protótipo */}
        {item.item_seguranca && (
          <span className="selo selo--par">
            <Icone nome="alerta" tamanho={14} /> Item de segurança: só em pares (2, 4, 6...)
          </span>
        )}
        {item.lado && (
          <span className="selo selo--lado">
            <Icone nome="setas" tamanho={14} /> Lado {item.lado}
          </span>
        )}
      </div>

      <div className="item-carrinho__unitario">
        <span className="item-carrinho__rotulo">Unitário</span>
        <span>{formatarPreco(item.preco)}</span>
      </div>

      <div className="item-carrinho__quantidade">
        <label htmlFor={idQuantidade} className="sr-only">
          Quantidade de {item.nome}
        </label>
        <div className="quantidade quantidade--pequena">
          <button
            type="button"
            className="quantidade__botao"
            onClick={() => mudarQuantidade(item.quantidade - passo)}
            disabled={item.quantidade <= passo}
          >
            <Icone nome="menos" tamanho={16} />
            <span className="sr-only">Diminuir quantidade de {item.nome}</span>
          </button>
          <input
            id={idQuantidade}
            className="quantidade__campo"
            type="number"
            min={passo}
            max={maxima}
            step={passo}
            inputMode="numeric"
            value={texto ?? item.quantidade}
            onChange={digitar}
            onBlur={confirmarDigitacao}
            onKeyDown={(evento) => evento.key === "Enter" && confirmarDigitacao()}
            aria-describedby={`${idMaximo}${dica ? ` ${idDica}` : ""}`}
          />
          <button
            type="button"
            className="quantidade__botao"
            onClick={() => mudarQuantidade(item.quantidade + passo)}
            disabled={item.quantidade >= maxima}
          >
            <Icone nome="mais" tamanho={16} />
            <span className="sr-only">Aumentar quantidade de {item.nome}</span>
          </button>
        </div>
        <p id={idMaximo} className="item-carrinho__maximo">
          máx. {maxima} {item.item_seguranca ? "(em pares)" : "em estoque"}
        </p>
        {/* role="status" faz o leitor de tela ler a explicação quando ela aparece */}
        <p id={idDica} className="item-carrinho__dica" role="status">
          {dica}
        </p>
      </div>

      <div className="item-carrinho__subtotal">
        <span className="item-carrinho__rotulo">Subtotal</span>
        <strong>{formatarPreco(subtotal)}</strong>
      </div>

      <button type="button" className="botao-icone botao-icone--perigo" onClick={onRemover}>
        <Icone nome="lixeira" tamanho={20} />
        <span className="sr-only">Remover {item.nome} do carrinho</span>
      </button>
    </li>
  );
};

export default ItemCarrinho;
