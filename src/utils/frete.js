// Cálculo de frete pelo CEP (RF07).
//
// SIMULAÇÃO: numa loja real, o valor e o prazo vêm da transportadora ou dos Correios.
// Aqui usamos uma tabela pelo PRIMEIRO número do CEP, que indica a região do país.
// A loja fica em São Paulo, então quanto mais longe, mais caro e mais demorado.
import { somenteDigitos } from "./validacoes";

const TABELA = {
  0: { regiao: "Grande São Paulo", base: 14.9, prazo: 2 },
  1: { regiao: "Interior e litoral de SP", base: 18.9, prazo: 3 },
  2: { regiao: "RJ e ES", base: 24.9, prazo: 4 },
  3: { regiao: "MG", base: 24.9, prazo: 4 },
  4: { regiao: "BA e SE", base: 34.9, prazo: 7 },
  5: { regiao: "PE, AL, PB e RN", base: 39.9, prazo: 8 },
  6: { regiao: "Norte, CE, PI e MA", base: 46.9, prazo: 10 },
  7: { regiao: "Centro-Oeste, TO e RO", base: 34.9, prazo: 6 },
  8: { regiao: "PR e SC", base: 26.9, prazo: 4 },
  9: { regiao: "RS", base: 29.9, prazo: 5 },
};

const POR_UNIDADE_EXTRA = 2.5; // cada peça a mais no pacote
const arredondar = (valor) => Math.round(valor * 100) / 100;

// Devolve as opções de entrega: [{ id, nome, valor, prazo_dias }]
// "unidades" é o total de peças do pedido (soma das quantidades).
export const calcularFrete = (cep, unidades) => {
  const digitos = somenteDigitos(cep);
  if (digitos.length !== 8) return [];

  const { base, prazo } = TABELA[digitos[0]];
  const economico = base + POR_UNIDADE_EXTRA * Math.max(0, unidades - 1);

  return [
    { id: "economico", nome: "Econômico", valor: arredondar(economico), prazo_dias: prazo },
    {
      id: "expresso",
      nome: "Expresso",
      valor: arredondar(economico * 1.7),
      prazo_dias: Math.max(1, Math.ceil(prazo / 2)),
    },
  ];
};

export const textoPrazo = (dias) => (dias === 1 ? "1 dia útil" : `${dias} dias úteis`);
