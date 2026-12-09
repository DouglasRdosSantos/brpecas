// Situações de um pedido (RF08 e RF13), na ordem em que acontecem.
//
// Ficam em utils, e não em database, porque as TELAS também usam
// (selo colorido, filtro da lista, linha do tempo do pedido). Assim uma tela
// não precisa importar um arquivo do banco só para saber o nome de uma situação.
//
// "Pendente de pagamento" → "Pago": quem muda é o pagamento (database/pagamentos.js).
// "Pago" → "Em separação" → "Enviado" → "Entregue": quem muda é o admin (database/gestaoPedidos.js).
// "Cancelado": o cliente (enquanto não pagou) ou a loja (até o envio).
export const STATUS = {
  pendente: "Pendente de pagamento",
  pago: "Pago",
  separacao: "Em separação",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
};
