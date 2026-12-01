import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
// MAP_SEED fixo: o vermelho nasce no canto superior esquerdo da base, com
// quatro células livres à direita.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

// Grava, a cada quadro, o deslocamento da câmera e a posição do boneco.
async function startRecording(page: Page) {
  await page.evaluate(() => {
    const win = window as unknown as { frames: { camera: number; self: number }[]; recording: boolean };
    const camera = document.querySelector("[data-cave-camera]")!;
    const self = document.querySelector('[data-player="self"]')!;
    win.frames = [];
    win.recording = true;
    const sample = () => {
      if (!win.recording) return;
      win.frames.push({ camera: new DOMMatrix(getComputedStyle(camera).transform).m41, self: self.getBoundingClientRect().x });
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  return () =>
    page.evaluate(() => {
      const win = window as unknown as { frames: { camera: number; self: number }[]; recording: boolean };
      win.recording = false;
      return win.frames;
    });
}

test("@spec:AC-149 andando vários blocos, a caverna desliza sem voltar e o boneco não sai do centro", async ({ browser }) => {
  const page = await enterCave(browser);
  const cellSize = (await page.locator('[data-cell][data-x="0"][data-y="0"]').boundingBox())!.width;

  const stop = await startRecording(page);
  await page.keyboard.down("d");
  await page.waitForTimeout(1000);
  await page.keyboard.up("d");
  await page.waitForTimeout(200);
  const frames = await stop();

  expect(frames.length).toBeGreaterThan(20);
  // Andar para a direita = a câmera vai para a esquerda (m41 diminui), nunca volta.
  for (let i = 1; i < frames.length; i++) expect(frames[i].camera).toBeLessThanOrEqual(frames[i - 1].camera + 0.5);
  const travelled = (frames[0].camera - frames[frames.length - 1].camera) / cellSize;
  expect(travelled).toBeGreaterThan(3.9);
  // O boneco fica no centro o tempo todo.
  for (const frame of frames) expect(Math.abs(frame.self - frames[0].self)).toBeLessThan(2);
});
