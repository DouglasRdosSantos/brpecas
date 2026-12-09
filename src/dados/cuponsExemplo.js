// Cupons e vales-presente de exemplo (RF09/RF14). O db.js grava esta lista
// na primeira vez que a tabela de cupons é criada, para dar para testar logo.
// As datas são calculadas a partir de hoje, então os exemplos não "vencem" com o tempo.
import { paraTextoData } from "../utils/formatarData";

// Data daqui a "dias" dias, no formato "AAAA-MM-DD" (negativo = no passado)
const daquiA = (dias) => {
  const data = new Date();
  data.setDate(data.getDate() + dias); // o Date já ajusta virada de mês e de ano
  return paraTextoData(data);
};

const gerarCuponsExemplo = () => {
  const criadoEm = new Date().toISOString();
  const base = { usos: 0, ativo: true, criado_em: criadoEm };

  return [
    // Cupom de 10% para todo mundo
    { ...base, codigo: "BEMVINDO10", categoria: "cupom", tipo: "percentual", valor: 10, validade: daquiA(365), limite_usos: 100 },
    // R$ 50 de desconto, só 5 usos
    { ...base, codigo: "FREIO50", categoria: "cupom", tipo: "fixo", valor: 50, validade: daquiA(30), limite_usos: 5 },
    // Vale-presente de R$ 100: vale para UMA compra
    { ...base, codigo: "VALE-100", categoria: "vale", tipo: "fixo", valor: 100, validade: daquiA(180), limite_usos: 1 },
    // Vencido: serve para testar a mensagem de recusa
    { ...base, codigo: "NATAL2025", categoria: "cupom", tipo: "percentual", valor: 15, validade: daquiA(-30), limite_usos: 50 },
  ];
};

export default gerarCuponsExemplo;
