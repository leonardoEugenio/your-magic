import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala e caverna únicas dos outros E2E: em série, cada teste fecha seus
// navegadores. MAP_SEED fixo: o vermelho nasce no canto da base, com parede acima.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const STEP_INTERVAL_MS = 150;
const CENTER = { x: 10, y: 9 };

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


test("@spec:AC-038 a caverna desliza a cada passo", async ({ browser }) => {
  const page = await enterCave(browser);
  const restingBox = await self(page).boundingBox();
  const cellSize = (await cell(page, 0, 0).boundingBox())!.width;

  // Grava, a cada quadro, a câmera e o boneco, durante um passo.
  await page.evaluate(() => {
    const win = window as unknown as { frames: { camera: number; selfX: number; selfY: number }[]; recording: boolean };
    const camera = document.querySelector("[data-cave-camera]")!;
    const sprite = document.querySelector('[data-player="self"]')!;
    win.frames = [];
    win.recording = true;
    const sample = () => {
      if (!win.recording) return;
      const box = sprite.getBoundingClientRect();
      win.frames.push({ camera: new DOMMatrix(getComputedStyle(camera).transform).m41, selfX: box.x, selfY: box.y });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await press(page, "d");
  await page.waitForTimeout(400);
  const frames = await page.evaluate(() => {
    const win = window as unknown as { frames: { camera: number; selfX: number; selfY: number }[]; recording: boolean };
    win.recording = false;
    return win.frames;
  });

  const start = frames[0].camera;
  const end = frames[frames.length - 1].camera;
  expect(start - end).toBeCloseTo(cellSize, 0);
  // O passo não é um salto: a câmera passa por posições no meio do caminho.
  const midway = frames.filter((frame) => frame.camera < start - 1 && frame.camera > end + 1);
  expect(midway.length).toBeGreaterThanOrEqual(2);
  // Durante o deslize, o boneco não sai do centro da tela.
  for (const frame of frames) {
    expect(Math.abs(frame.selfX - restingBox!.x)).toBeLessThan(2);
    expect(Math.abs(frame.selfY - restingBox!.y)).toBeLessThan(2);
  }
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
