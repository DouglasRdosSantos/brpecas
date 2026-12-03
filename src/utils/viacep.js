// Preenche o endereço a partir do CEP usando o ViaCEP (https://viacep.com.br),
// um serviço público e gratuito. Se ele não responder, a pessoa preenche à mão:
// o checkout nunca depende dele para funcionar.
import { somenteDigitos } from "./validacoes";

// Devolve { logradouro, bairro, cidade, uf }, ou null se o CEP não existe.
// Lança erro se não conseguir falar com o ViaCEP (sem internet, fora do ar...).
export const buscarCep = async (cep) => {
  const digitos = somenteDigitos(cep);

  // Desiste depois de 5 segundos, para a tela não ficar esperando para sempre
  const resposta = await fetch(`https://viacep.com.br/ws/${digitos}/json/`, {
    signal: AbortSignal.timeout(5000),
  });
  if (!resposta.ok) throw new Error(`ViaCEP respondeu ${resposta.status}`);

  const dados = await resposta.json();
  if (dados.erro) return null; // o ViaCEP responde { erro: true } para CEP que não existe

  return {
    logradouro: dados.logradouro ?? "",
    bairro: dados.bairro ?? "",
    cidade: dados.localidade ?? "",
    uf: dados.uf ?? "",
  };
};
