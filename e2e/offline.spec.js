// PWA: a loja abre e funciona sem internet depois da primeira visita.
import { expect, test } from "./apoio";

// Aqui o service worker fica ligado: é ele que guarda os arquivos da loja para o modo offline
test.use({ serviceWorkers: "allow" });

test("sem internet, o catálogo continua abrindo com as peças do banco", async ({ page, context }) => {
  // 1ª visita, com internet: o service worker é instalado e as peças vão para o IndexedDB
  await page.goto("/");
  await expect(page.getByText("Pastilha de freio dianteira").first()).toBeVisible();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  // Sem internet
  await context.setOffline(true);
  await page.goto("/catalogo");

  // As 12 peças vêm do IndexedDB; a página mostra as 8 primeiras, em ordem de nome
  await expect(page.getByText("12 peças encontradas")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Amortecedor dianteiro" })).toBeVisible();
});
