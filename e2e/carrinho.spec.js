// Regras do carrinho vistas pelo cliente (RF06, RN-03, RN-05 e RNF11).
import { expect, test } from "./apoio";

test("RN-03: item de segurança é adicionado em par", async ({ page }) => {
  await page.goto("/pecas/1"); // amortecedor dianteiro
  await expect(page.getByText("Item de segurança: vendido somente em pares.")).toBeVisible();

  await page.getByRole("button", { name: "Adicionar o par ao carrinho" }).click();
  await expect(
    page.getByText("Amortecedor dianteiro: 2 unidades adicionadas (item de segurança, vendido em pares).")
  ).toBeVisible();
});

test("RN-05: ao comprar o farol esquerdo, a loja oferece o direito", async ({ page }) => {
  await page.goto("/pecas/5"); // farol esquerdo
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

  await expect(page.getByText("Você adicionou só o lado esquerdo: Farol esquerdo.")).toBeVisible();
  await page.getByRole("button", { name: "Adicionar lado direito" }).click();

  await page.goto("/carrinho");
  await expect(page.getByRole("link", { name: "Carrinho, 2 itens" })).toBeVisible();
});

test("RNF11: o carrinho muda na hora em todas as abas abertas", async ({ context }) => {
  const abaDaPeca = await context.newPage();
  const abaDoCarrinho = await context.newPage();

  await abaDoCarrinho.goto("/carrinho");
  await expect(abaDoCarrinho.getByRole("heading", { name: "Seu carrinho está vazio" })).toBeVisible();

  await abaDaPeca.goto("/pecas/4");
  await abaDaPeca.getByRole("button", { name: "Adicionar ao carrinho" }).click();

  // A outra aba atualiza sozinha, sem recarregar a página
  await expect(abaDoCarrinho.getByRole("heading", { name: "Meu carrinho" })).toBeVisible();
  await expect(abaDoCarrinho.getByText("Pastilha de freio dianteira").first()).toBeVisible();
});
