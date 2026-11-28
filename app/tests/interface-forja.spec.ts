import { expect, test, type Browser } from "@playwright/test";

// Forja da be09 com a IA falsa do servidor de testes. O nome é "Arma" seguido do pedido e o preço é o primeiro número dele.
async function enterCave(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-104 erro da forja não muda a posição da barra, do campo nem do botão", async ({ browser }) => {
  const page = await enterCave(browser);
  const bar = page.getByRole("list", { name: "Barra de armas" });
  const field = page.getByLabel("Descreva sua arma");
  const button = page.getByRole("button", { name: "Criar arma" });
  const before = [await bar.boundingBox(), await field.boundingBox(), await button.boundingBox()];

  await field.fill("falhar agora");
  await button.click();
  await expect(page.getByRole("form", { name: "Forja" }).getByRole("alert")).toBeVisible();

  const after = [await bar.boundingBox(), await field.boundingBox(), await button.boundingBox()];
  expect(after).toEqual(before);
});

test("@spec:AC-105 sucesso mostra o custo da arma", async ({ browser }) => {
  const page = await enterCave(browser);
  await page.getByLabel("Descreva sua arma").fill("espada 3");
  await page.getByRole("button", { name: "Criar arma" }).click();
  await expect(page.getByRole("status")).toHaveText("Arma espada 3 criada — custa 3 pontos de matéria");
});

test("@spec:AC-106 botão desativado tem cursor de bloqueio e por cima muda de cor", async ({ browser }) => {
  const page = await enterCave(browser);
  const button = page.getByRole("button", { name: "Criar arma" });
  await expect(button).toBeDisabled();
  await expect(button).toHaveCSS("cursor", "not-allowed");

  await page.getByLabel("Descreva sua arma").fill("espada 3");
  const normal = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
  await button.hover();
  await expect.poll(() => button.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(normal);
});
