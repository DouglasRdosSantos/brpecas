// Fluxo completo de compra pelo navegador: cadastro, carrinho, checkout e pagamento
// (RF01, RF02, RF06, RF07, RF08 e RNF08).
import { cadastrarEEntrar, chegarAoPagamento, expect, preencherCartao, test } from "./apoio";

test("compra completa com cartão aprovado", async ({ page }) => {
  await cadastrarEEntrar(page);
  await chegarAoPagamento(page);

  // R$ 129,90 da pastilha + R$ 14,90 de frete
  await preencherCartao(page, "4111 1111 1111 1111");
  await page.getByRole("button", { name: /Pagar R\$\s144,80/ }).click();

  // Aprovado: a loja leva para a página do pedido
  await expect(page).toHaveURL("/pedidos/1");
  await expect(page.getByRole("heading", { name: "Pedido BR-000001" })).toBeVisible();
  await expect(page.getByText("Pagamento aprovado!")).toBeVisible();
});

test("RNF08: cartão recusado mantém o pedido pendente e deixa tentar de novo", async ({ page }) => {
  await cadastrarEEntrar(page);
  await chegarAoPagamento(page);

  await preencherCartao(page, "4000 0000 0000 0002");
  await page.getByRole("button", { name: /Pagar/ }).click();

  await expect(
    page.getByText("O banco emissor recusou o pagamento. Tente outro cartão ou outra forma de pagamento.")
  ).toBeVisible();
  await expect(page).toHaveURL("/pedidos/1/pagamento");
  // Os dados continuam preenchidos: basta trocar o número
  await expect(page.getByLabel("Nome impresso no cartão")).toHaveValue("MARIA DA SILVA");

  await page.getByLabel("Número do cartão").fill("5555 5555 5555 4444");
  await page.getByLabel("Código de segurança (CVV)").fill("123");
  await page.getByRole("button", { name: /Pagar/ }).click();
  await expect(page.getByText("Pagamento aprovado!")).toBeVisible();
});

test("RF07: sem login, o checkout manda para o login", async ({ page }) => {
  await page.goto("/pecas/4");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await page.goto("/carrinho");
  await page.getByRole("link", { name: "Continuar para identificação" }).click();
  await expect(page).toHaveURL("/entrar");
});
