// Datas: todas as funções de formatar e montar datas da loja ficam aqui.
// Recebem uma data em qualquer formato que o new Date() entende:
// um Date, um número de milissegundos ou um texto ISO ("2026-12-07T21:04:00.000Z").

// "7 de dezembro de 2026 às 21:04"
export const formatarDataHora = (data) =>
  new Date(data).toLocaleString("pt-BR", { dateStyle: "long", timeStyle: "short" });

// Versão curta, para tabelas: "07/12/2026, 21:04"
export const formatarDataCurta = (data) =>
  new Date(data).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

// Só o dia: "07/12/2026"
export const formatarDia = (data) => new Date(data).toLocaleDateString("pt-BR");

// Só a hora: "21:04"
export const formatarHora = (data) =>
  new Date(data).toLocaleTimeString("pt-BR", { timeStyle: "short" });

// ---------- Datas em texto "AAAA-MM-DD" (o formato do <input type="date">) ----------
// Usadas na validade dos cupons (RF09/RF14). Ficam em texto de propósito:
// comparar "2026-01-05" < "2026-12-01" funciona, e o fuso horário não atrapalha.

// Date -> "2026-12-07". Usa a data LOCAL (do Brasil), e não toISOString(),
// que usa o horário de Londres e às 22h já estaria no "dia seguinte".
export const paraTextoData = (data) => {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
};

export const dataDeHoje = () => paraTextoData(new Date());

// "2026-12-31" vira "31/12/2026" (sem passar pelo new Date, que poderia mudar o dia pelo fuso)
export const formatarTextoData = (texto) => texto.split("-").reverse().join("/");
