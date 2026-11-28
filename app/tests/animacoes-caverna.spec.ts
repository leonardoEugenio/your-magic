import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala e caverna únicas dos outros E2E: em série, cada teste fecha seus
// navegadores. MAP_SEED fixo: o vermelho nasce no canto da base, com parede acima.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const STEP_INTERVAL_MS = 150;
const CENTER = { x: 10, y: 7 };

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

// Vira o boneco para `key` sem quebrar a parede da frente: com o soco na mão,
// encostar já quebraria (be06). Usa um espaço vazio da barra e volta ao soco.
async function turn(page: Page, key: string) {
  await press(page, "2");
  await press(page, key);
  await press(page, "1");
}

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const self = (page: Page) => page.locator('[data-player="self"]');
const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);

const camera = (page: Page) => page.locator("[data-cave-camera]");

// Deslocamento horizontal da câmera (px), movido a cada quadro pelo laço do PixiJS (be15).
const cameraX = (page: Page) => camera(page).evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);

test("@spec:AC-038 a caverna desliza a cada passo", async ({ browser }) => {
  const page = await enterCave(browser);
  const restingBox = await self(page).boundingBox();
  const start = await cameraX(page);
  const cellSize = (await cell(page, 0, 0).boundingBox())!.width;

  // O passo não é um salto: a câmera passa por posições no meio do caminho.
  await press(page, "d");
  await expect.poll(() => cameraX(page), { intervals: [5] }).toBeLessThan(start - 1);
  const midway = await cameraX(page);
  expect(midway).toBeGreaterThan(start - cellSize + 1);

  // Durante o deslize, o boneco não sai do centro da tela.
  const movingBox = await self(page).boundingBox();
  expect(Math.abs(movingBox!.x - restingBox!.x)).toBeLessThan(2);
  expect(Math.abs(movingBox!.y - restingBox!.y)).toBeLessThan(2);

  await expect.poll(() => cameraX(page)).toBeCloseTo(start - cellSize, 0);
});

test("@spec:AC-041 a parede quebra em pedaços", async ({ browser }) => {
  const puncher = await enterCave(browser);
  const watcher = await enterCave(browser);
  const above = cell(puncher, CENTER.x, CENTER.y - 1);
  await expect(above).toHaveAttribute("data-cell", "#");

  await turn(puncher, "w");
  await press(puncher, " ");

  await expect(above).toHaveAttribute("data-breaking", "true");
  expect(await above.locator('[data-part="debris"]').count()).toBeGreaterThanOrEqual(3);
  // Quem também enxerga a parede vê os destroços.
  await expect(watcher.locator('[data-breaking="true"]')).toHaveCount(1);

  // Em cerca de 300 ms os destroços somem e fica o caminho aberto.
  await expect(above).not.toHaveAttribute("data-breaking", "true", { timeout: 1000 });
  await expect(above.locator('[data-part="debris"]')).toHaveCount(0);
  await expect(above).toHaveAttribute("data-cell", ".");
});
