import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

async function enterCave(browser: Browser): Promise<Page> {
  // Tela de computador.
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  // Tela inicial da be42: cria a própria sala (o anfitrião fica no Vermelho) e começa a partida.
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await page.getByRole("button", { name: "Começar partida" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-432 a faixa de vida e munição começa e termina junto com a fileira de itens (±2 px)", async ({ browser }) => {
  const page = await enterCave(browser);
  const strip = page.locator('[data-hud="status-bars"]');
  const row = page.locator('[data-hud="weapon-row"]');
  await expect(strip).toBeVisible();
  await expect(row).toBeVisible();

  const [stripBox, rowBox] = await Promise.all([strip.boundingBox(), row.boundingBox()]);
  expect(Math.abs(stripBox!.x - rowBox!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(stripBox!.x + stripBox!.width - (rowBox!.x + rowBox!.width))).toBeLessThanOrEqual(2);
  // A faixa fica logo acima da fileira.
  expect(stripBox!.y + stripBox!.height).toBeLessThanOrEqual(rowBox!.y);
});
