import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
// MAP_SEED fixo: o jogador nasce no canto superior esquerdo da base vermelha (5 × 5).
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

// O servidor ignora passos com menos de 100 ms entre si.
const STEP_INTERVAL_MS = 150;

async function step(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const center = (page: Page) => page.locator('[data-cell][data-x="10"][data-y="7"]');
const mapCell = (page: Page, x: string, y: string) => page.locator(`[data-cell][data-map-x="${x}"][data-map-y="${y}"]`);

async function visibleMapCells(page: Page): Promise<Set<string>> {
  const keys = await page
    .locator('[data-cell][data-vis="visivel"]')
    .evaluateAll((cells) => cells.map((cell) => `${cell.getAttribute("data-map-x")},${cell.getAttribute("data-map-y")}`));
  return new Set(keys);
}

test("@spec:AC-098 luz plena perto do jogador, mais fraca no limite, borda desfocada e HUD fora da sombra", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(center(page)).toHaveAttribute("data-light", "1.00");

  const lights = await page
    .locator('[data-cell][data-vis="visivel"]')
    .evaluateAll((cells) => cells.map((cell) => Number(cell.getAttribute("data-light"))));
  expect(Math.min(...lights)).toBeLessThan(1);
  expect(Math.min(...lights)).toBeGreaterThan(0);

  // Borda suave: a camada de sombra passa por um desfoque gaussiano.
  const layer = page.locator("[data-light-layer]");
  await expect(layer.locator("feGaussianBlur")).toHaveCount(1);
  await expect(layer.locator("g[filter]")).toHaveCount(1);

  // A luz acompanha o jogador: depois de andar, o centro continua plenamente aceso.
  await step(page, "d");
  await expect(center(page).locator('[data-player="self"]')).toBeVisible();
  await expect(center(page)).toHaveAttribute("data-light", "1.00");

  // Os HUDs não estão dentro do mundo sombreado e aparecem nítidos.
  for (const hud of ['[data-hud="top"]', '[data-hud="bottom"]']) {
    const outside = await page.locator(hud).evaluate((el) => !el.closest("[data-cave-world]"));
    expect(outside).toBe(true);
    const style = await page.locator(hud).evaluate((el) => ({ opacity: getComputedStyle(el).opacity, filter: getComputedStyle(el).filter }));
    expect(style).toEqual({ opacity: "1", filter: "none" });
  }
});

test("@spec:AC-099 o que saiu da visão fica em penumbra; o nunca visto fica preto e sem jogadores", async ({ browser }) => {
  const page = await enterCave(browser);
  const seen = await visibleMapCells(page);

  // Atravessa a base até o canto oposto: o canto de partida sai do raio de visão.
  for (const key of ["d", "d", "d", "d", "s", "s", "s", "s"]) {
    await step(page, key);
    for (const cell of await visibleMapCells(page)) seen.add(cell);
  }

  const explored = page.locator('[data-cell][data-vis="explorado"]');
  await expect.poll(() => explored.count()).toBeGreaterThan(0);
  const exploredCells = await explored.evaluateAll((cells) =>
    cells.map((cell) => ({
      key: `${cell.getAttribute("data-map-x")},${cell.getAttribute("data-map-y")}`,
      char: cell.getAttribute("data-cell"),
      memory: cell.getAttribute("data-memory"),
      tiles: cell.querySelectorAll("[data-tile]").length,
      players: cell.querySelectorAll("[data-player]").length,
    })),
  );
  for (const cell of exploredCells) {
    expect(seen.has(cell.key)).toBe(true);
    // O servidor não manda mais a célula; a tela desenha a lembrança dela, sem jogadores.
    expect(cell.char).toBe(" ");
    expect(cell.memory).toMatch(/^[#.Xrb]$/);
    expect(cell.tiles).toBe(1);
    expect(cell.players).toBe(0);
  }

  const unknown = await page.locator('[data-cell][data-vis="desconhecido"]').evaluateAll((cells) =>
    cells.map((cell) => ({
      key: `${cell.getAttribute("data-map-x")},${cell.getAttribute("data-map-y")}`,
      tiles: cell.querySelectorAll("[data-tile]").length,
    })),
  );
  expect(unknown.length).toBeGreaterThan(0);
  for (const cell of unknown) {
    expect(seen.has(cell.key)).toBe(false);
    expect(cell.tiles).toBe(0);
  }
});

test("@spec:AC-093 a mesma célula do mapa mostra o mesmo desenho de chão depois que o jogador anda", async ({ browser }) => {
  const page = await enterCave(browser);
  // Uma célula de chão à vista (de preferência com pedrinhas).
  const floors = page.locator('[data-cell="."][data-vis="visivel"]');
  const withPebbles = floors.filter({ has: page.locator('[data-decor="pedra"]') });
  const target = (await withPebbles.count()) > 0 ? withPebbles.first() : floors.first();
  const x = (await target.getAttribute("data-map-x"))!;
  const y = (await target.getAttribute("data-map-y"))!;
  const before = await target.locator('[data-tile="floor"]').innerHTML();
  const screenXBefore = await target.getAttribute("data-x");

  await step(page, "d");
  const after = mapCell(page, x, y);
  // A célula mudou de lugar na tela (a câmera andou), mas o desenho é o mesmo.
  await expect(after).not.toHaveAttribute("data-x", screenXBefore!);
  expect(await after.locator('[data-tile="floor"]').innerHTML()).toBe(before);
  await expect(after.locator('[data-decor]:not([data-decor="pedra"])')).toHaveCount(0);
});
