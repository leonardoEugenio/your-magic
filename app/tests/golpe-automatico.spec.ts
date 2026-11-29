import { expect, test, type Browser, type Page } from "@playwright/test";
import { expectSelfOnCell } from "./self-on-cell";

// Mesma sala e caverna únicas dos outros E2E: em série, cada teste fecha seus
// navegadores. MAP_SEED fixo: o vermelho nasce no canto superior esquerdo da
// base, com parede acima e quatro células livres à direita.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const CENTER = { x: 10, y: 9 };
// O placar muda de nome na be05 ("Pontos de matéria"); o valor é o que importa.
const points = (value: number) => new RegExp(`Pontos de (construção|matéria): ${value}$`);

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);
const flagX = async (page: Page) => Number(await page.locator('[data-cell="r"]').getAttribute("data-x"));

// Conta, no próprio boneco, os passos (cada passo troca as pernas de lugar) e
// os golpes (data-punches muda a cada golpe).
async function countActions(page: Page) {
  await page.evaluate(() => {
    const win = window as unknown as { steps: number; punches: number };
    win.steps = 0;
    win.punches = 0;
    // O boneco fica no mundo, fora da grade (be13): observa o mundo inteiro.
    const grid = document.querySelector("[data-cave-world]")!;
    new MutationObserver((records) => {
      for (const record of records) {
        const element = record.target as Element;
        if (!element.closest('[data-player="self"]')) continue;
        // Cada golpe soma 1 em data-punches do boneco.
        if (record.attributeName === "y" && element.getAttribute("data-part") === "leg") win.steps += 0.5;
        if (record.attributeName === "data-punches") win.punches += 1;
      }
    }).observe(grid, { attributes: true, subtree: true, attributeFilter: ["y", "data-punches"] });
  });
  return () =>
    page.evaluate(() => {
      const { steps, punches } = window as unknown as { steps: number; punches: number };
      return { steps, punches };
    });
}

test("@spec:AC-064 encostar andando com o soco quebra a parede", async ({ browser }) => {
  const page = await enterCave(browser);
  const above = cell(page, CENTER.x, CENTER.y - 1);
  await expect(above).toHaveAttribute("data-cell", "#");

  await page.keyboard.press("w");

  await expect(above).toHaveAttribute("data-cell", ".");
  await expect(page.locator('[data-player="self"]')).toHaveAttribute("data-facing", "up");
  await expectSelfOnCell(page, cell(page, CENTER.x, CENTER.y));
  await expect(page.getByText(points(1))).toBeVisible();
});

test("@spec:AC-067 segurar Espaço e uma direção anda e bate ao mesmo tempo", async ({ browser }) => {
  const page = await enterCave(browser);
  const actions = await countActions(page);

  await page.keyboard.down("d");
  await page.keyboard.down(" ");
  await page.waitForTimeout(1000);
  await page.keyboard.up(" ");
  await page.keyboard.up("d");

  const { steps, punches } = await actions();
  expect(steps).toBeGreaterThanOrEqual(2);
  expect(punches).toBeGreaterThanOrEqual(2);
});

test("@spec:AC-068 soltar a tecla para o boneco na hora", async ({ browser }) => {
  const page = await enterCave(browser);
  const startX = await flagX(page);

  await page.keyboard.down("d");
  await expect.poll(() => flagX(page)).toBeLessThan(startX);
  await page.keyboard.up("d");

  await page.waitForTimeout(150);
  const stoppedAt = await flagX(page);
  await page.waitForTimeout(500);
  expect(await flagX(page)).toBe(stoppedAt);
});
