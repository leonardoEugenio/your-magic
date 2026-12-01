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
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-136 a loja abre pelo botão do HUD e pela tecla B, e fecha com Esc", async ({ browser }) => {
  const page = await enterCave(browser);
  const shop = page.getByRole("dialog", { name: "Loja" });

  await page.locator('[data-hud="top"]').getByRole("button", { name: "Loja" }).click();
  await expect(shop).toBeVisible();
  for (const name of ["Picareta", "Espada", "Arco", "Pistola", "C4"]) {
    await expect(shop.getByRole("listitem", { name })).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(shop).toBeHidden();

  await page.keyboard.press("b");
  await expect(shop).toBeVisible();
  await page.keyboard.press("b");
  await expect(shop).toBeHidden();
});

test("@spec:AC-138 recém-chegado, sem matéria, não consegue comprar nada", async ({ browser }) => {
  const page = await enterCave(browser);
  await page.keyboard.press("b");
  const card = page.getByRole("dialog", { name: "Loja" }).getByRole("listitem", { name: "Picareta" });
  await expect(card.getByRole("button", { name: "Faltam 6 de matéria" })).toBeDisabled();
});
