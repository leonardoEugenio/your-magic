import { expect, test, type Browser, type Page } from "@playwright/test";
import { expectSelfOnCell } from "./self-on-cell";

// Mesma sala e mesma caverna únicas dos outros E2E: em série, cada teste
// fecha seus navegadores. O servidor sobe com MAP_SEED fixo, então o jogador
// vermelho nasce sempre na mesma célula, com uma parede logo acima.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const CENTER = { x: 10, y: 9 };

// O servidor ignora passos e socos com menos de 100 ms entre si: o teste
// espera um pouco mais que isso entre uma tecla e outra, como um jogador real.
const STEP_INTERVAL_MS = 150;

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);
const slot = (page: Page, number: number) => page.getByRole("list", { name: "Barra de armas" }).locator(`[data-slot="${number}"]`);
const teamList = (page: Page, team: "Vermelho" | "Azul") => page.getByRole("list", { name: `Time ${team}` });

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-025 sem arma corpo a corpo, andar contra a parede só bloqueia", async ({ browser }) => {
  const page = await enterCave(browser);
  const above = cell(page, CENTER.x, CENTER.y - 1);
  await expect(above).toHaveAttribute("data-cell", "#");

  // Espaço vazio da barra: com o soco na mão, encostar quebraria (be06, AC-064).
  await press(page, "2");
  await press(page, "w");
  await press(page, "w");

  // Segue no mesmo lugar, a parede está inteira e não houve ponto de matéria.
  await page.waitForTimeout(300);
  await expect(above).toHaveAttribute("data-cell", "#");
  await expectSelfOnCell(page, cell(page, CENTER.x, CENTER.y));
  await expect(page.getByText("Pontos de matéria: 0")).toBeVisible();
});

test("@spec:AC-026 barra com 9 espaços e o soco no primeiro", async ({ browser }) => {
  const page = await enterCave(browser);
  const bar = page.getByRole("list", { name: "Barra de armas" });

  await expect(bar.locator("[data-slot]")).toHaveCount(9);
  for (let number = 1; number <= 9; number++) {
    await expect(slot(page, number)).toContainText(String(number));
  }
  await expect(slot(page, 1)).toContainText("soco");
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "true");
  for (let number = 2; number <= 9; number++) {
    await expect(slot(page, number)).toHaveAttribute("data-weapon", "");
    await expect(slot(page, number)).toHaveAttribute("data-selected", "false");
  }
});

test("@spec:AC-027 as teclas 1 a 9 selecionam o espaço", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "true");

  await page.keyboard.press("4");
  await expect(slot(page, 4)).toHaveAttribute("data-selected", "true");
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "false");

  await page.keyboard.press("9");
  await expect(slot(page, 9)).toHaveAttribute("data-selected", "true");
  await expect(slot(page, 4)).toHaveAttribute("data-selected", "false");
});

test("@spec:AC-028 a rodinha do mouse passa para o próximo ou o anterior", async ({ browser }) => {
  const page = await enterCave(browser);
  await page.keyboard.press("9");
  await expect(slot(page, 9)).toHaveAttribute("data-selected", "true");

  // Para baixo: do 9 volta ao 1.
  await page.mouse.wheel(0, 100);
  await expect(slot(page, 1)).toHaveAttribute("data-selected", "true");

  // Para cima: do 1 volta ao 9.
  await page.mouse.wheel(0, -100);
  await expect(slot(page, 9)).toHaveAttribute("data-selected", "true");
});

test("@spec:AC-029 espaço vazio selecionado não bate", async ({ browser }) => {
  const page = await enterCave(browser);
  const above = cell(page, CENTER.x, CENTER.y - 1);

  await page.keyboard.press("2");
  await expect(slot(page, 2)).toHaveAttribute("data-selected", "true");
  await press(page, "w"); // com o espaço vazio, só vira o boneco para a parede
  await press(page, " ");

  await page.waitForTimeout(300);
  await expect(above).toHaveAttribute("data-cell", "#");
  await expect(page.getByText("Pontos de matéria: 0")).toBeVisible();
});

test("@spec:AC-030 escolher o time deixa só a caverna na tela", async ({ browser }) => {
  const page = await enterCave(browser);

  await expect(teamList(page, "Vermelho")).toHaveCount(0);
  await expect(teamList(page, "Azul")).toHaveCount(0);
  // A troca de time fica no menu do topo (be44).
  await expect(page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" })).toBeVisible();

  // A caverna ocupa a maior parte da altura da tela.
  const grid = await page.getByRole("grid", { name: "Caverna" }).boundingBox();
  const viewport = page.viewportSize();
  expect(grid!.height).toBeGreaterThan(viewport!.height * 0.6);
});

test("@spec:AC-031 trocar de time pela caverna", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(page.locator('[data-cell="r"]')).toHaveCount(1);

  await page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Trocar de time" }).click();
  await expect(teamList(page, "Vermelho")).toBeVisible();
  await page.getByRole("button", { name: "Entrar no Azul" }).click();

  await expect(teamList(page, "Azul")).toHaveCount(0);
  await expect(page.locator('[data-cell="b"]')).toHaveCount(1);
  await expect(page.locator('[data-cell="r"]')).toHaveCount(0);
});
