// Login do administrador em duas etapas (RF03 e RNF02).
import { SENHA_ADMIN, expect, test } from "./apoio";

test("o administrador entra com senha e com o código enviado por e-mail", async ({ page, context }) => {
  await page.goto("/admin/entrar");
  await page.getByLabel("Usuário ou e-mail").fill("admin");
  await page.getByLabel("Senha", { exact: true }).fill(SENHA_ADMIN);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { name: "Verificação em duas etapas" })).toBeVisible();

  // O código chega na caixa de e-mails simulada, aberta numa outra aba
  const caixaDeEmails = await context.newPage();
  await caixaDeEmails.goto("/emails");
  const codigo = await caixaDeEmails.locator(".email__codigo strong").first().textContent();
  expect(codigo).toMatch(/^\d{6}$/);

  await page.getByLabel("Código").fill(codigo);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/admin");
  await expect(page.getByRole("heading", { name: "Painel do administrador" })).toBeVisible();
});

test("o painel não abre sem login", async ({ page }) => {
  await page.goto("/admin/pecas");
  await expect(page).toHaveURL("/admin/entrar");
});
