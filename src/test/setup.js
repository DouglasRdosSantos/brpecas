// Roda antes de cada arquivo de teste (veja vitest.config.js).
//
// O Node não tem IndexedDB (ele só existe no navegador). O fake-indexeddb cria um
// IndexedDB completo na memória, com tabelas, índices e transações, para os testes
// de src/database rodarem o mesmo código que roda na loja.
import "fake-indexeddb/auto";
