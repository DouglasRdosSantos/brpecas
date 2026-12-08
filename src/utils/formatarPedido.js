// Textos e cores de um pedido. Usado na página do cliente (PedidoPage)
// e nas páginas do administrador (GerenciarPedidos e AdminPedido).
import { STATUS } from "../database/pagamentos";
import { formatarPreco } from "./formatarPreco";

export const formatarDataHora = (data) =>
  new Date(data).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" });

// Versão curta, para tabelas: "07/12/2026 21:04"
export const formatarDataCurta = (data) =>
  new Date(data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// Texto do pagamento já aprovado, ex.: "Cartão Visa final 1111, 3x de R$ 50,00"
export const descreverPagamento = (pagamento) => {
  switch (pagamento.metodo) {
    case "cartao": {
      const parcelas =
        pagamento.parcelas > 1
          ? `${pagamento.parcelas}x de ${formatarPreco(pagamento.valor_parcela)}`
          : "à vista";
      return `Cartão ${pagamento.bandeira} final ${pagamento.final}, ${parcelas}`;
    }
    case "pix":
      return "Pix";
    case "boleto":
      return "Boleto";
    case "carteira":
      return `Carteira digital (${pagamento.carteira})`;
    default:
      return pagamento.metodo;
  }
};

// Cor do selo de cada situação (vira a classe CSS "selo--{tipo}"):
// laranja = esperando pagamento; azul = em andamento; verde = entregue; vermelho = cancelado
export const tipoDoStatus = (status) => {
  switch (status) {
    case STATUS.pendente:
      return "pendente";
    case STATUS.entregue:
      return "sucesso";
    case STATUS.cancelado:
      return "cancelado";
    default:
      return "andamento"; // Pago, Em separação e Enviado
  }
};
