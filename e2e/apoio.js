// Apoio dos testes de ponta a ponta: o "test" com a internet controlada e os passos repetidos.
import { test as base, expect } from "@playwright/test";

// Os testes não dependem da internet:
// - API do fornecedor (mockapi.io): a resposta é bloqueada, e a loja usa as peças de exemplo
//   (dados/pecasExemplo.js). Assim os testes sabem quais peças, preços e estoques existem.
// - ViaCEP: responde sempre o mesmo endereço, sem chamar o serviço de verdade.
// A troca vale para todas as abas do teste (por isso fica no "context", e não na "page").
export const test = base.extend({
  context: async ({ context }, usar) => {
    await context.route(/mockapi\.io/, (rota) => rota.abort());
    await context.route(/viacep\.com\.br/, (rota) =>
      rota.fulfill({
        json: { logradouro: "Avenida Paulista", bairro: "Bela Vista", localidade: "São Paulo", uf: "SP" },
      })
    );
    await usar(context);
  },
});

export { expect };

export const SENHA_CLIENTE = "Abcdef1!";
export const SENHA_ADMIN = "BRPecas@Admin2026";

// Cadastra um cliente, confirma o e-mail pela caixa simulada (/emails) e entra na conta.
// Cada teste roda num navegador limpo, então o mesmo e-mail e CPF servem para todos.
export const cadastrarEEntrar = async (page, email = "maria@exemplo.com") => {
  await page.goto("/cadastro");
  await page.getByLabel("Nome completo").fill("Maria da Silva");
  await page.getByLabel("CPF", { exact: true }).fill("529.982.247-25");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Celular com DDD").fill("(11) 98765-4321");
  await page.getByLabel("Data de nascimento").fill("1990-05-10");
  await page.getByLabel("Senha", { exact: true }).fill(SENHA_CLIENTE);
  await page.getByLabel("Confirme a senha").fill(SENHA_CLIENTE);
  await page.getByLabel(/Li e aceito/).check();
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();

  // O link de confirmação está na caixa de e-mails simulada (o e-mail mais novo vem primeiro)
  await page.goto("/emails");
  await page.getByRole("link", { name: "Confirmar meu e-mail" }).first().click();
  await expect(page.getByText("Sua conta está ativa. Agora é só entrar.")).toBeVisible();

  await page.goto("/entrar");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA_CLIENTE);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL("/");
};

// Coloca 1 pastilha de freio (R$ 129,90) no carrinho, passa pelo checkout com um endereço
// novo em São Paulo (frete econômico de R$ 14,90) e para na tela de pagamento.
export const chegarAoPagamento = async (page) => {
  await page.goto("/pecas/4");
  await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
  await expect(page.getByText("Pastilha de freio dianteira adicionado ao carrinho.")).toBeVisible();

  await page.goto("/carrinho");
  await page.getByRole("link", { name: "Continuar para identificação" }).click();
  await expect(page).toHaveURL("/checkout");

  // Cliente novo não tem endereço: o formulário já aparece aberto
  await page.getByLabel("CEP").fill("01310-100");
  await expect(page.getByLabel("Rua / Avenida")).toHaveValue("Avenida Paulista"); // veio do ViaCEP
  await page.getByLabel("Número", { exact: true }).fill("1000");
  await page.getByRole("button", { name: "Usar este endereço" }).click();

  await page.getByRole("button", { name: "Continuar para pagamento" }).click();
  await expect(page.getByRole("heading", { name: "Falta pouco! Finalize o pagamento" })).toBeVisible();
};

export const preencherCartao = async (page, numero) => {
  await page.getByLabel("Número do cartão").fill(numero);
  await page.getByLabel("Nome impresso no cartão").fill("MARIA DA SILVA");
  await page.getByLabel("Validade", { exact: true }).fill("12/35");
  await page.getByLabel("Código de segurança (CVV)").fill("123");
};
