// RNF09 e RNF10: a loja cabe na tela de um celular pequeno e não tem falhas de acessibilidade.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./apoio";

const PAGINAS = ["/", "/catalogo", "/pecas/1", "/carrinho", "/entrar", "/cadastro"];

test.describe("RNF09: celular de 320 px de largura", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const caminho of PAGINAS) {
    test(`${caminho} não tem rolagem para o lado`, async ({ page }) => {
      await page.goto(caminho);
      await page.waitForLoadState("networkidle");

      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(sobra).toBe(0);
    });
  }
});

test.describe("RNF10: acessibilidade (axe, regras WCAG 2.1 AA)", () => {
  for (const caminho of PAGINAS) {
    test(`${caminho} sem falhas de acessibilidade`, async ({ page }) => {
      await page.goto(caminho);
      await page.waitForLoadState("networkidle");

      const resultado = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();

      // Mostra no relatório qual regra falhou e em quais elementos
      const falhas = resultado.violations.map(
        (falha) => `${falha.id}: ${falha.help} (${falha.nodes.map((no) => no.target.join(" ")).join(", ")})`
      );
      expect(falhas).toEqual([]);
    });
  }
});
