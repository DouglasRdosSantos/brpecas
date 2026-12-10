// Configuração dos testes de ponta a ponta (Playwright).
//
// O Playwright abre um navegador de verdade (Chromium) e usa a loja como uma pessoa usaria:
// clica, digita, troca de aba, fica sem internet. Os testes ficam na pasta e2e/.
//
//   npm run test:e2e      roda os testes (faz o build e abre a loja sozinho)
//   npm run test:e2e:ui   abre a janela do Playwright para ver cada passo
//
// Na primeira vez, instale o navegador: npx playwright install chromium
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // Cada teste tem o seu próprio navegador "limpo" (IndexedDB vazio), então dá para rodar
  // vários ao mesmo tempo. O hash da senha (RNF01) deixa alguns passos mais lentos.
  fullyParallel: true,
  timeout: 60000,
  expect: { timeout: 10000 },
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: "http://localhost:4173",
    // Guarda print e "gravação" dos passos quando um teste falha (abre no relatório HTML)
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    locale: "pt-BR",
    // O service worker (PWA) fica desligado nos testes: com ele ligado, o Playwright não
    // consegue trocar as respostas da API do fornecedor e do ViaCEP pelas de teste.
    // O teste do modo offline (e2e/offline.spec.js) liga o service worker de novo.
    serviceWorkers: "block",
  },

  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],

  // Os testes usam a versão de produção (a mesma da Vercel), com o service worker do PWA.
  // O build é refeito a cada execução para testar sempre o código atual.
  webServer: {
    command: "npm run build && npm run preview -- --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
