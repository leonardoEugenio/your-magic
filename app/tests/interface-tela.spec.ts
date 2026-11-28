import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

type Size = { width: number; height: number };
const DESKTOP: Size = { width: 1920, height: 1080 };
const LAPTOP: Size = { width: 1280, height: 720 };
const PHONE: Size = { width: 390, height: 844 };

async function enterCave(browser: Browser, viewport: Size): Promise<Page> {
  const page = await (await browser.newContext({ viewport })).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

type Box = { x: number; y: number; width: number; height: number };

function overlaps(a: Box, b: Box): boolean {
  // 1 px de folga para arredondamento de subpixel.
  return a.x + a.width > b.x + 1 && b.x + b.width > a.x + 1 && a.y + a.height > b.y + 1 && b.y + b.height > a.y + 1;
}

for (const size of [DESKTOP, LAPTOP, PHONE]) {
  test(`@spec:AC-088 o jogo ocupa a tela toda sem rolagem em ${size.width} × ${size.height}`, async ({ browser }) => {
    const page = await enterCave(browser, size);
    const screen = await page.locator('[data-screen="cave"]').boundingBox();
    expect(screen).toEqual({ x: 0, y: 0, width: size.width, height: size.height });

    const scroll = await page.evaluate(() => {
      const root = document.scrollingElement!;
      return { x: root.scrollWidth - root.clientWidth, y: root.scrollHeight - root.clientHeight };
    });
    expect(scroll).toEqual({ x: 0, y: 0 });
  });
}

test("@spec:AC-089 a caverna aparece inteira, quadrada, centralizada e é o maior elemento", async ({ browser }) => {
  const page = await enterCave(browser, DESKTOP);
  const grid = page.getByRole("grid", { name: "Caverna" });
  const box = (await grid.boundingBox())!;

  // 21 × 15 células inteiras dentro da janela, todas quadradas.
  await expect(grid.locator("[data-cell]")).toHaveCount(21 * 15);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(DESKTOP.width);
  expect(box.y + box.height).toBeLessThanOrEqual(DESKTOP.height);
  expect(box.width / box.height).toBeCloseTo(21 / 15, 1);
  const cell = (await grid.locator('[data-cell][data-x="0"][data-y="0"]').boundingBox())!;
  expect(Math.abs(cell.width - cell.height)).toBeLessThan(1);

  // Centralizada na horizontal e ocupando pelo menos metade da tela.
  expect(Math.abs(box.x + box.width / 2 - DESKTOP.width / 2)).toBeLessThan(2);
  expect(box.width * box.height).toBeGreaterThanOrEqual((DESKTOP.width * DESKTOP.height) / 2);

  // Sem moldura: a grade não tem borda e o fundo em volta é a escuridão da página.
  const style = await grid.evaluate((el) => {
    const css = getComputedStyle(el);
    return { border: css.borderTopWidth, page: getComputedStyle(document.querySelector('[data-screen="cave"]')!).backgroundColor };
  });
  expect(style.border).toBe("0px");
  expect(style.page).toBe("rgb(11, 7, 16)");

  // O desenho da caverna se estende até as quatro bordas da tela, por trás dos HUDs.
  const memory = (await page.locator("[data-cave-memory]").boundingBox())!;
  expect(memory.x).toBeLessThanOrEqual(0);
  expect(memory.y).toBeLessThanOrEqual(0);
  expect(memory.x + memory.width).toBeGreaterThanOrEqual(DESKTOP.width);
  expect(memory.y + memory.height).toBeGreaterThanOrEqual(DESKTOP.height);
  // HUDs translúcidos: a caverna aparece por trás deles.
  for (const hud of ['[data-hud="top"]', '[data-hud="bottom"]']) {
    const image = await page.locator(hud).evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(image).toContain("gradient");
    // Gradiente com cor de alfa < 1 (rgba): não é um painel opaco.
    expect(image).toMatch(/rgba\(11, 7, 16, 0?\.\d+\)/);
  }
});

for (const size of [DESKTOP, PHONE]) {
  test(`@spec:AC-091 barra de armas e forja ficam abaixo da caverna, inteiras, em ${size.width} × ${size.height}`, async ({ browser }) => {
    const page = await enterCave(browser, size);
    const grid = (await page.getByRole("grid", { name: "Caverna" }).boundingBox())!;
    const bar = page.getByRole("list", { name: "Barra de armas" });
    const forge = page.getByRole("form", { name: "Forja" });
    await expect(bar).toBeVisible();
    await expect(forge).toBeVisible();

    for (const part of [bar, forge, page.locator("[data-slot]").last(), page.getByRole("button", { name: "Criar arma" })]) {
      const box = (await part.boundingBox())!;
      // Inteiro dentro da tela, abaixo da caverna e sem cobrir nenhuma célula.
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width + 0.5);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height + 0.5);
      expect(box.y).toBeGreaterThanOrEqual(grid.y + grid.height - 1);
      expect(overlaps(box, grid)).toBe(false);
    }

    // Clicável: o campo da forja recebe o foco.
    await page.getByLabel("Descreva sua arma").click();
    await expect(page.getByLabel("Descreva sua arma")).toBeFocused();
  });
}

test("@spec:AC-092 a página declara viewport-fit=cover e os HUDs recuam pela área segura", async ({ browser }) => {
  const page = await enterCave(browser, PHONE);
  const content = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(content).toContain("viewport-fit=cover");

  const top = await page.locator('[data-hud="top"]').getAttribute("style");
  const bottom = await page.locator('[data-hud="bottom"]').getAttribute("style");
  expect(top).toContain("env(safe-area-inset-top)");
  expect(bottom).toContain("env(safe-area-inset-bottom)");
});
