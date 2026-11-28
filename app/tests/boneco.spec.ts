import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const STEP_INTERVAL_MS = 150;

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

async function enterCave(browser: Browser, team: "Vermelho" | "Azul" = "Vermelho"): Promise<{ page: Page; name: string }> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  const name = `mago_${Math.random().toString(36).slice(2, 8)}`;
  await page.goto("/");
  await page.getByLabel("Username").fill(name);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: `Entrar no ${team}` }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return { page, name };
}

const self = (page: Page) => page.locator('[data-player="self"]');
const others = (page: Page) => page.locator('[data-player="other"]');
// Posição vertical das pernas: muda quando elas trocam de lugar.
const legsY = (page: Page) => self(page).locator('[data-part="leg"]').evaluateAll((legs) => legs.map((leg) => leg.getAttribute("y")).join(","));

test("@spec:AC-032 cada jogador é um boneco com nome e faixa do time", async ({ browser }) => {
  // As bases ficam longe uma da outra, então os dois que se enxergam entram
  // no mesmo time; o azul confere a cor da faixa na própria tela.
  const first = await enterCave(browser, "Vermelho");
  const second = await enterCave(browser, "Vermelho");

  const seen = others(first.page);
  await expect(seen).toHaveCount(1);
  await expect(seen).toContainText(second.name);
  await expect(seen.locator('[data-part="body"]')).toHaveCount(1);
  await expect(seen.locator('[data-part="eye"]')).toHaveCount(2);
  await expect(seen.locator('[data-part="arm"], [data-part="arm-weapon"]')).toHaveCount(2);
  await expect(seen.locator('[data-part="leg"]')).toHaveCount(2);
  await expect(seen.locator('[data-part="band"]')).toHaveAttribute("fill", "#dc2626");
  await expect(first.page.getByText(second.name, { exact: true })).toBeVisible();

  const blue = await enterCave(browser, "Azul");
  await expect(self(blue.page)).toHaveAttribute("data-team", "azul");
  await expect(self(blue.page).locator('[data-part="band"]')).toHaveAttribute("fill", "#2563eb");
  await expect(blue.page.getByText(blue.name, { exact: true })).toBeVisible();
});

test("@spec:AC-033 o rosto olha para onde o boneco virou", async ({ browser }) => {
  const first = await enterCave(browser, "Vermelho");
  const second = await enterCave(browser, "Vermelho");
  await expect(self(first.page)).toHaveAttribute("data-facing", "right");
  await expect(self(first.page).locator('[data-part="eye"]').first()).toHaveAttribute("cx", "11");

  await press(first.page, "s");
  await expect(self(first.page)).toHaveAttribute("data-facing", "down");
  await expect(self(first.page).locator('[data-part="eye"]').first()).toHaveAttribute("cy", "12");
  await expect(others(second.page).first()).toHaveAttribute("data-facing", "down");

  const blue = await enterCave(browser, "Azul");
  await expect(self(blue.page)).toHaveAttribute("data-facing", "left");
});

test("@spec:AC-034 as pernas alternam ao andar", async ({ browser }) => {
  const { page } = await enterCave(browser);
  await expect(self(page)).toHaveAttribute("data-pose", "parado");
  const before = await legsY(page);

  await press(page, "d");
  await expect(self(page)).toHaveAttribute("data-pose", "andando");
  await expect.poll(() => legsY(page)).not.toBe(before);
  await expect(self(page)).toHaveAttribute("data-pose", "parado");
  const afterOne = await legsY(page);

  await press(page, "a");
  await expect.poll(() => legsY(page)).not.toBe(afterOne);
  await expect(self(page)).toHaveAttribute("data-pose", "andando");
});

test("@spec:AC-035 o braço estica ao bater", async ({ browser }) => {
  const { page } = await enterCave(browser);
  const arm = self(page).locator('[data-part="arm-weapon"]');
  await expect(self(page)).toHaveAttribute("data-facing", "right");
  const restX = Number(await arm.getAttribute("x"));

  await press(page, " ");
  await expect(self(page)).toHaveAttribute("data-pose", "batendo");
  expect(Number(await arm.getAttribute("x"))).toBeGreaterThan(restX);

  await expect(self(page)).toHaveAttribute("data-pose", "parado");
  expect(Number(await arm.getAttribute("x"))).toBe(restX);
});

test("@spec:AC-036 a arma selecionada aparece na mão", async ({ browser }) => {
  const first = await enterCave(browser);
  const second = await enterCave(browser);

  await expect(self(first.page)).toHaveAttribute("data-weapon", "soco");
  await expect(self(first.page).locator('[data-part="fist"]')).toHaveCount(1);
  await expect(others(second.page).first()).toHaveAttribute("data-weapon", "soco");
  await expect(others(second.page).first().locator('[data-part="fist"]')).toHaveCount(1);

  await first.page.keyboard.press("2");
  await expect(self(first.page)).toHaveAttribute("data-weapon", "");
  await expect(self(first.page).locator('[data-part="fist"]')).toHaveCount(0);
  await expect(others(second.page).first().locator('[data-part="fist"]')).toHaveCount(0);
});
