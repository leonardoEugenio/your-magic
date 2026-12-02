import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única dos outros E2E: em série, cada teste fecha seus navegadores.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

// be44: a loja só abre com F perto da loja da própria casa (o jogador nasce colado nela).
async function openShop(page: Page) {
  await expect(page.locator('[data-hud="interact-hint"] [data-line]')).toBeVisible();
  await page.keyboard.press("f");
}

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  // Tela inicial da be42: cria a própria sala (o anfitrião fica no Vermelho) e começa a partida.
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await page.getByRole("button", { name: "Começar partida" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-136 perto da loja da própria casa, F abre a loja; Esc e Fechar fecham; não há mais botão nem tecla B", async ({ browser }) => {
  const page = await enterCave(browser);
  const shop = page.getByRole("dialog", { name: "Loja" });
  await expect(page.getByTitle("Loja (B)")).toHaveCount(0);

  await openShop(page);
  await expect(shop).toBeVisible();
  // O catálogo de hoje vem em abas, com cada item num botão (a primeira aba traz a Picareta).
  await expect(shop.getByRole("button", { name: "Picareta" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(shop).toBeHidden();

  await page.keyboard.press("b");
  await expect(shop).toBeHidden();
  await openShop(page);
  await expect(shop).toBeVisible();
  await shop.getByRole("button", { name: "Fechar a loja" }).click();
  await expect(shop).toBeHidden();
});

test("@spec:AC-138 recém-chegado, sem matéria, não consegue comprar nada", async ({ browser }) => {
  const page = await enterCave(browser);
  await openShop(page);
  const card = page.getByRole("dialog", { name: "Loja" }).getByRole("listitem", { name: "Picareta" });
  await expect(card.getByRole("button", { name: "Faltam 6 de matéria" })).toBeDisabled();
});
