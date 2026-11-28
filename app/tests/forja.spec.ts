import { expect, test, type Browser, type Page } from "@playwright/test";

// Forja de armas (be05) com a IA falsa do servidor de testes (WEAPON_AI fake).
// O nome é "Arma" seguido do prompt, o preço é o primeiro número do prompt, e
// a palavra "falhar" faz a IA falhar. Com MAP_SEED 1 o vermelho nasce com uma
// coluna de paredes logo acima. Cada "w" contra a parede quebra (golpe
// automático da be06) e o "w" seguinte anda para a célula aberta.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const CENTER = { x: 10, y: 7 };
const STEP_INTERVAL_MS = 250;

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);
const slot = (page: Page, number: number) => page.getByRole("list", { name: "Barra de armas" }).locator(`[data-slot="${number}"]`);
const self = (page: Page) => page.locator('[data-player="self"]');
const points = (page: Page, value: number) => page.getByText(`Pontos de matéria: ${value}`, { exact: true });

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

// Quebra a parede logo acima com o soco na mão (golpe automático ao andar contra ela).
async function breakWallAbove(page: Page) {
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
  await press(page, "w");
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", ".");
}

async function stepUp(page: Page) {
  await press(page, "w");
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
}

async function forge(page: Page, prompt: string) {
  await page.getByLabel("Descreva sua arma").fill(prompt);
  await page.getByRole("button", { name: "Criar arma" }).click();
}

test("@spec:AC-063 o placar se chama Pontos de matéria", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(points(page, 0)).toBeVisible();
  await expect(page.getByText(/Pontos de construção/)).toHaveCount(0);
});

test("@spec:AC-043 @spec:AC-044 com pontos a arma vai para o espaço 2, é paga, vai para a mão e brilha roxo", async ({ browser }) => {
  const page = await enterCave(browser);
  await breakWallAbove(page);
  await expect(points(page, 1)).toBeVisible();

  await forge(page, "espada 1");

  await expect(slot(page, 2)).toHaveAttribute("data-weapon", "Arma espada 1");
  await expect(self(page)).toHaveAttribute("data-forging", "true");
  await expect(slot(page, 2)).toHaveAttribute("data-selected", "true");
  await expect(points(page, 0)).toBeVisible();
  await expect(self(page)).toHaveAttribute("data-weapon", "Arma espada 1");
  // O brilho dura cerca de 600 ms e some.
  await expect(self(page)).not.toHaveAttribute("data-forging", "true", { timeout: 2000 });
});

test("@spec:AC-045 enquanto a IA trabalha a forja vira a barra Criando e não aceita outro pedido", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(page.getByRole("button", { name: "Criar arma" })).toBeDisabled();

  await forge(page, "espada 3");

  await expect(page.getByRole("progressbar", { name: "Criando “espada 3”…" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Criar arma" })).toHaveCount(0);
  await expect(slot(page, 2)).toHaveAttribute("data-weapon", "Arma espada 3");
});

test("@spec:AC-046 IA que falha mostra a mensagem e não gasta nada", async ({ browser }) => {
  const page = await enterCave(browser);
  await breakWallAbove(page);

  await forge(page, "falhar agora");

  await expect(page.getByRole("form", { name: "Forja" }).getByRole("alert")).toHaveText(
    "Não foi possível criar a arma. Tente de novo.",
  );
  await expect(points(page, 1)).toBeVisible();
  await expect(slot(page, 2)).toHaveAttribute("data-weapon", "");
});

test("@spec:AC-048 digitar na forja não mexe o boneco", async ({ browser }) => {
  const page = await enterCave(browser);
  const field = page.getByLabel("Descreva sua arma");
  await field.click();

  await page.keyboard.type("wasd 2 ", { delay: 80 });

  await expect(field).toHaveValue("wasd 2 ");
  await page.waitForTimeout(300);
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
  await expect(cell(page, CENTER.x, CENTER.y).locator('[data-player="self"]')).toBeVisible();
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "true");
  await expect(points(page, 0)).toBeVisible();
});

test("@spec:AC-049 @spec:AC-050 @spec:AC-051 sem pontos a arma fica em construção, enche a cada parede e vai para a mão", async ({ browser }) => {
  const page = await enterCave(browser);
  await breakWallAbove(page);

  await forge(page, "lança 3");

  const progress = slot(page, 2).getByRole("progressbar");
  await expect(progress).toHaveText("1/3");
  await expect(points(page, 0)).toBeVisible();
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "true");

  await stepUp(page);
  await breakWallAbove(page);
  await expect(progress).toHaveText("2/3");
  await expect(points(page, 0)).toBeVisible();

  await stepUp(page);
  await breakWallAbove(page);
  await expect(slot(page, 2)).toHaveAttribute("data-status", "pronta");
  await expect(progress).toHaveCount(0);
  await expect(slot(page, 2)).toHaveAttribute("data-selected", "true");
  await expect(self(page)).toHaveAttribute("data-weapon", "Arma lança 3");
});

test("@spec:AC-069 erro da API aparece num toast que fecha", async ({ browser }) => {
  const page = await enterCave(browser);

  await forge(page, "falhar de novo");

  const toast = page.getByRole("alert", { name: "Erro da API da IA" });
  await expect(toast).toContainText("Gemini respondeu 400 INVALID_ARGUMENT: falha simulada pela IA falsa");
  await toast.getByRole("button", { name: "Fechar" }).click();
  await expect(toast).toHaveCount(0);
});
