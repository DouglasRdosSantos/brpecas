// Apoio para os testes do banco (src/database/*.test.js).
import { IDBFactory } from "fake-indexeddb";
import { vi } from "vitest";

// Cada teste começa com um banco NOVO e vazio, para um teste não interferir no outro.
// - new IDBFactory(): um IndexedDB novo na memória (o do teste anterior é esquecido).
// - vi.resetModules(): o db.js guarda "as peças já foram preparadas" numa variável do módulo.
//   Sem isso, o banco novo ficaria sem as peças de exemplo. Por isso os testes importam
//   os arquivos de database com "await import(...)" DEPOIS de chamar esta função.
export const comecarBancoNovo = () => {
  globalThis.indexedDB = new IDBFactory();
  vi.resetModules();
};

// IDs dos administradores criados pelo db.js na primeira abertura (dados/adminInicial.js)
export const ADMIN_ID = 1;
export const SUPORTE_ID = 2;

// CPF válido (passa na conta dos dígitos verificadores), usado só nos testes
export const CPF_VALIDO = "52998224725";

// Endereço em São Paulo: CEP começando com 0 = frete base de R$ 14,90 (utils/frete.js)
export const ENDERECO_SP = {
  cep: "01310-100",
  rua: "Avenida Paulista",
  numero: "1000",
  bairro: "Bela Vista",
  cidade: "São Paulo",
  uf: "SP",
};

// Grava um cliente direto na tabela, já confirmado. É mais rápido que o cadastrarCliente
// (que calcula o hash da senha) e serve para os testes que só precisam de um cliente pronto.
export const criarClienteDireto = async (conectarDB, dados = {}) => {
  const banco = await conectarDB();
  return banco.add("usuarios", {
    perfil: "cliente",
    tipo_documento: "CPF",
    nome: "Cliente Teste",
    email: `cliente${Math.random()}@teste.com`,
    documento: CPF_VALIDO,
    verificado: true,
    ...dados,
  });
};
