import { expect, test, type Browser, type Page } from "@playwright/test";

// Forja da be10 com a IA falsa do servidor de testes. O nome é "Arma" seguido do
// pedido, o preço é o primeiro número do pedido e a palavra "falhar" faz a IA falhar.
// O jogador entra sem pontos de matéria, então a arma criada fica em construção.
async function enterCave(browser: Browser, viewport = { width: 1280, height: 720 }): Promise<Page> {
  const page = await (await browser.newContext({ viewport })).newPage();
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const forgeForm = (page: Page) => page.getByRole("form", { name: "Forja" });

test("@spec:AC-107 carregando e construindo, a forja mostra só a barra", async ({ browser }) => {
  const page = await enterCave(browser);
  await page.getByLabel("Descreva sua arma").fill("lança 3");
  await page.getByRole("button", { name: "Criar arma" }).click();

  await expect(forgeForm(page).getByRole("progressbar", { name: "Arma lança 3 0/3" })).toBeVisible();
  await expect(forgeForm(page).getByRole("button")).toHaveCount(0);
  await expect(page.getByTestId("forge-message")).toBeEmpty();
  await page.context().close();
});

test("@spec:AC-108 enviar limpa o campo; se a IA falhar o pedido volta", async ({ browser }) => {
  const page = await enterCave(browser);
  const field = page.getByLabel("Descreva sua arma");

  await field.fill("falhar agora");
  await field.press("Enter");
  await expect(forgeForm(page).getByRole("alert")).toBeVisible();
  await expect(field).toHaveValue("falhar agora");

  await field.fill("espada 1");
  await field.press("Enter");
  await expect(forgeForm(page).getByRole("progressbar", { name: "Criando “espada 1”…" })).toBeVisible();
  // Sem pontos a arma fica em construção; dois "w" contra a parede acima (be11) dão o ponto que falta.
  await expect(forgeForm(page).getByRole("progressbar", { name: "Arma espada 1 0/1" })).toBeVisible();
  await page.keyboard.press("w");
  await page.waitForTimeout(250);
  await page.keyboard.press("w");
  await expect(page.getByLabel("Descreva sua arma")).toHaveValue("");
  await page.context().close();
});

for (const [name, viewport] of [
  ["computador", { width: 1280, height: 720 }],
  ["celular", { width: 390, height: 844 }],
] as const) {
  test(`@spec:AC-110 campo e botão centralizados na tela (${name})`, async ({ browser }) => {
    const page = await enterCave(browser, viewport);
    const field = await page.getByLabel("Descreva sua arma").boundingBox();
    const button = await page.getByRole("button", { name: "Criar arma" }).boundingBox();
    const left = field!.x;
    const right = button!.x + button!.width;
    expect(Math.abs((left + right) / 2 - viewport.width / 2)).toBeLessThanOrEqual(2);

    const before = [await page.getByLabel("Descreva sua arma").boundingBox(), button];
    await page.getByLabel("Descreva sua arma").fill("falhar agora");
    await page.getByRole("button", { name: "Criar arma" }).click();
    const alert = forgeForm(page).getByRole("alert");
    await expect(alert).toBeVisible();
    await expect(alert).toHaveCSS("text-align", "center");
    const alertBox = await alert.boundingBox();
    expect(alertBox!.y).toBeGreaterThanOrEqual(field!.y + field!.height);
    const after = [await page.getByLabel("Descreva sua arma").boundingBox(), await page.getByRole("button", { name: "Criar arma" }).boundingBox()];
    expect(after).toEqual(before);
    await page.context().close();
  });
}
