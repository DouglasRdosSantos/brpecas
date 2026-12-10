// Configuração dos testes automatizados (Vitest).
//
// O Vitest é o executor de testes feito pela mesma equipe do Vite: entende os mesmos
// "import" e o mesmo import.meta.env do projeto, sem configuração extra.
// Este arquivo fica separado do vite.config.js para os testes não carregarem os plugins
// do site (PWA e devtools), que não fazem diferença para testar as regras e o banco.
//
//   npm test             roda todos os testes uma vez
//   npm run test:watch   fica rodando e repete os testes a cada arquivo salvo
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Os testes rodam no Node, sem navegador: as regras (utils) e o banco (database)
    // não usam tela. O IndexedDB vem do fake-indexeddb (veja src/test/setup.js).
    environment: "node",
    // Só os testes de src/. Os da pasta e2e/ são do Playwright (veja playwright.config.js).
    include: ["src/**/*.test.{js,jsx}"],
    setupFiles: ["./src/test/setup.js"],
    // A senha usa PBKDF2 com 600 mil repetições (RNF01): os testes de login demoram um pouco
    testTimeout: 30000,
  },
});
