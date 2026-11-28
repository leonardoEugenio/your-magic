import { expect, test, type Browser, type Page } from "@playwright/test";

// Revelação da arma criada (be10) com a IA falsa do servidor de testes. O nome é
// "Arma" seguido do pedido e o preço é o primeiro número dele. Com MAP_SEED 1 o
// vermelho nasce com uma coluna de paredes logo acima; cada "w" contra a parede
// quebra a parede e dá 1 ponto de matéria, e o "w" seguinte anda para a célula aberta.
const CENTER = { x: 10, y: 7 };
const STEP_INTERVAL_MS = 250;

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);
const card = (page: Page) => page.getByRole("status", { name: "Arma criada" });
const screenArea = (page: Page) => page.locator('[data-screen="cave"]');

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

async function breakWallAbove(page: Page) {
  // A parede aguenta dois socos (be11): o segundo a quebra e dá o ponto.
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
  await press(page, "w");
  await press(page, "w");
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", ".");
}

async function forge(page: Page, prompt: string) {
  await page.getByLabel("Descreva sua arma").fill(prompt);
  await page.getByRole("button", { name: "Criar arma" }).click();
}

test("@spec:AC-109 @spec:AC-105 @spec:AC-120 arma pronta: a tela treme e o cartão mostra a arma e o custo", async ({ browser }) => {
  const page = await enterCave(browser);
  await breakWallAbove(page);

  await forge(page, "espada 1");

  await expect(card(page)).toBeVisible();
  await expect(card(page)).toContainText("Arma espada 1");
  await expect(card(page)).toContainText("Tipo: corpo a corpo");
  await expect(card(page)).toContainText("custa 1 pontos de matéria");
  await expect(screenArea(page)).toHaveAttribute("data-shaking", "true");
  await expect(screenArea(page)).toHaveCSS("animation-name", "screen-shake");
  await expect(page.getByTestId("reveal-particles").locator("[data-particle]")).toHaveCount(40);
  await expect(page.getByTestId("reveal-particles").locator("[data-particle]").first()).toHaveCSS("animation-name", "reveal-particle");

  // Com o cartão na tela, as teclas continuam movendo o boneco: ele sobe para a célula aberta.
  await press(page, "w");
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
  await expect(card(page)).toBeVisible();

  // Some sozinho depois de ~2,5 s.
  await expect(card(page)).toHaveCount(0, { timeout: 4000 });
  await expect(screenArea(page)).not.toHaveAttribute("data-shaking", "true");
  await page.context().close();
});

test("@spec:AC-109 clicar no cartão fecha antes do tempo", async ({ browser }) => {
  const page = await enterCave(browser);
  await breakWallAbove(page);
  await forge(page, "espada 1");

  await card(page).getByRole("button").click();
  await expect(card(page)).toHaveCount(0, { timeout: 1000 });
  await page.context().close();
});

test("@spec:AC-111 arma em construção só é revelada quando fica pronta", async ({ browser }) => {
  const page = await enterCave(browser);

  await forge(page, "lança 1");

  await expect(page.getByRole("form", { name: "Forja" }).getByRole("progressbar", { name: "Arma lança 1 0/1" })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(card(page)).toHaveCount(0);
  await expect(screenArea(page)).not.toHaveAttribute("data-shaking", "true");

  await breakWallAbove(page);

  await expect(card(page)).toBeVisible();
  await expect(card(page)).toContainText("Arma lança 1");
  await expect(screenArea(page)).toHaveAttribute("data-shaking", "true");
  await page.context().close();
});
