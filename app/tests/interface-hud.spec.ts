import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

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

test("@spec:AC-075 o topo traz matéria, seta e troca de time numa faixa de até 64 px sem cobrir a caverna", async ({ browser }) => {
  const page = await enterCave(browser);
  const hud = page.locator('[data-hud="top"]');

  // Recém-chegado: 0 pontos; o texto acompanha o número da view.
  await expect(hud.getByText(/^Pontos de matéria: \d+$/)).toBeVisible();
  await expect(hud.locator("svg").first()).toBeVisible();
  await expect(hud.getByRole("img", { name: "Seta para a bandeira inimiga" })).toBeVisible();
  await expect(hud.getByRole("button", { name: "Trocar de time" })).toBeVisible();

  // Uma única faixa: os três itens ficam na mesma linha.
  const boxes = await Promise.all([
    hud.getByText(/^Pontos de matéria/).boundingBox(),
    hud.getByRole("img", { name: "Seta para a bandeira inimiga" }).boundingBox(),
    hud.getByRole("button", { name: "Trocar de time" }).boundingBox(),
  ]);
  const hudBox = await hud.boundingBox();
  expect(hudBox!.height).toBeLessThanOrEqual(64);
  for (const box of boxes) {
    expect(box!.y).toBeGreaterThanOrEqual(hudBox!.y);
    expect(box!.y + box!.height).toBeLessThanOrEqual(hudBox!.y + hudBox!.height);
  }

  // A faixa não cobre nenhuma célula da caverna.
  const grid = await page.getByRole("grid", { name: "Caverna" }).boundingBox();
  expect(hudBox!.y + hudBox!.height).toBeLessThanOrEqual(grid!.y + 1);
});

test("@spec:AC-091 'Trocar de time' clareia por cima, afunda ao pressionar e apaga desativado", async ({ browser }) => {
  const page = await enterCave(browser);
  const button = page.getByRole("button", { name: "Trocar de time" });
  const style = () => button.evaluate((el) => {
    const css = getComputedStyle(el);
    return { filter: css.filter, translate: css.translate, opacity: css.opacity, cursor: css.cursor };
  });

  await page.mouse.move(0, 300);
  const normal = await style();

  await button.hover();
  const hover = await style();
  expect(hover.filter).not.toBe(normal.filter);

  await page.mouse.down();
  const pressed = await style();
  expect(pressed.translate).not.toBe(normal.translate);
  expect(pressed.filter).not.toBe(hover.filter);
  await page.mouse.up();
  // O clique abre a lista de times; só o estado visual interessa aqui.
  await page.getByRole("button", { name: "Voltar para a caverna" }).click();

  await page.mouse.move(0, 300);
  await button.evaluate((el) => el.setAttribute("disabled", ""));
  const disabled = await style();
  expect(Number(disabled.opacity)).toBeLessThan(Number(normal.opacity));
  expect(disabled.cursor).toBe("not-allowed");
});
