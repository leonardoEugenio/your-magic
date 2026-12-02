import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";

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
  // Tela inicial da be42: cria a própria sala (o anfitrião fica no Vermelho) e começa a partida.
  await page.getByRole("button", { name: "Criar", exact: true }).click();
  await page.getByRole("button", { name: "Começar partida" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

// A lista de times aberta por cima da caverna (TeamSwitch).
const teamList = (page: Page) => page.getByRole("button", { name: "Voltar para a caverna" });

// be44: "Trocar de time" e "Cheats" moram no menu do jogo (ícone do topo ou Esc).
const openMenu = async (page: Page) => {
  await page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" }).click();
  return page.getByRole("dialog", { name: "Menu" });
};

test("@spec:AC-090 o topo traz matéria, seta e o menu (com a troca de time) numa faixa de até 64 px sem cobrir a caverna", async ({ browser }) => {
  const page = await enterCave(browser);
  const hud = page.locator('[data-hud="top"]');

  // Recém-chegado: o número de materiais acompanha o da view.
  await expect(hud.getByLabel(/^Materiais: \d+$/)).toBeVisible();
  await expect(hud.locator("svg").first()).toBeVisible();
  await expect(hud.getByRole("img", { name: "Seta para a bandeira inimiga" })).toBeVisible();
  await expect(hud.getByRole("button", { name: "Menu" })).toBeVisible();

  // Uma única faixa: os três itens ficam na mesma linha.
  const boxes = await Promise.all([
    hud.getByLabel(/^Materiais/).boundingBox(),
    hud.getByRole("img", { name: "Seta para a bandeira inimiga" }).boundingBox(),
    hud.getByRole("button", { name: "Menu" }).boundingBox(),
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

  // A troca de time continua a um clique do topo: dentro do menu.
  await expect((await openMenu(page)).getByRole("button", { name: "Trocar de time" })).toBeVisible();
});

test("@spec:AC-106 'Trocar de time' (no menu) clareia por cima, afunda ao pressionar e apaga desativado", async ({ browser }) => {
  const page = await enterCave(browser);
  await openMenu(page);
  const button = page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Trocar de time" });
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

  await openMenu(page);
  await page.mouse.move(0, 300);
  await button.evaluate((el) => el.setAttribute("disabled", ""));
  const disabled = await style();
  expect(Number(disabled.opacity)).toBeLessThan(Number(normal.opacity));
  expect(disabled.cursor).toBe("not-allowed");
});

// be44 (US-145): topo em três colunas e o menu do jogo.

test("@spec:AC-435 o topo em pixel art: FPS e ping e os recursos à esquerda, o placar no meio e o botão do menu à direita", async ({ browser }) => {
  const page = await enterCave(browser);
  const hud = page.locator('[data-hud="top"]');
  const perf = hud.locator("[data-perf-stats]");
  const resources = hud.locator('[data-hud="own-resources"]');
  const menu = hud.getByRole("button", { name: "Menu" });

  await expect(perf).toContainText("FPS");
  await expect(perf).toContainText("Ping");
  await expect(resources.getByLabel(/^Materiais: \d+$/)).toBeVisible();
  await expect(resources.getByLabel(/^Material industrial: \d+$/)).toBeVisible();
  await expect(resources.getByRole("img", { name: "Seta para a bandeira inimiga" })).toBeVisible();
  // O ícone do menu é pixel art (a folha hud/topo), não um caractere.
  await expect(menu.locator('[data-item-icon="menu"]')).toHaveCSS("background-image", /sprites\/hud\/topo\.png/);

  // A barra de pedra com friso dourado corre o topo; as pílulas são de pedra (FPS) e dourada (recursos).
  await expect(hud.locator('[data-item-icon="trilho"]').first()).toBeVisible();
  await expect(resources.locator('[data-item-icon="pilula-ouro-meio"]')).toBeVisible();
  await expect(menu.locator('[data-item-icon="botao"]')).toBeVisible();

  // Pílulas à esquerda, placar no meio e o menu à direita, sem se cobrirem.
  const board = hud.getByRole("status", { name: /^Placar/ });
  const [perfBox, resourcesBox, boardBox, menuBox, hudBox] = await Promise.all([perf.boundingBox(), resources.boundingBox(), board.boundingBox(), menu.boundingBox(), hud.boundingBox()]);
  expect(perfBox!.x + perfBox!.width).toBeLessThan(resourcesBox!.x);
  expect(resourcesBox!.x + resourcesBox!.width).toBeLessThan(boardBox!.x);
  expect(boardBox!.x + boardBox!.width).toBeLessThan(menuBox!.x);
  expect(Math.abs(boardBox!.x + boardBox!.width / 2 - (hudBox!.x + hudBox!.width / 2))).toBeLessThan(4);
  expect(hudBox!.x + hudBox!.width - (menuBox!.x + menuBox!.width)).toBeLessThan(24);

  // "Cheats" e "Trocar de time" não ficam mais soltos no topo.
  await expect(hud.getByRole("button", { name: /Cheats/ })).toHaveCount(0);
  await expect(hud.getByRole("button", { name: "Trocar de time" })).toHaveCount(0);
});

test("@spec:AC-436 Esc ou o ícone abrem o menu na moldura da loja; Esc ou o fechar fecham", async ({ browser }) => {
  const page = await enterCave(browser);
  const dialog = page.getByRole("dialog", { name: "Menu" });
  const menuButton = page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" });

  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");
  // Em desenvolvimento (o servidor dos testes) aparecem os três botões.
  for (const name of ["Cheats", "Trocar de time", "Sair da sala"]) await expect(dialog.getByRole("button", { name })).toBeVisible();
  // A moldura da loja: parede de pedra (ladrilho da caverna) em volta.
  await expect(dialog).toHaveCSS("background-image", /sprites\/tiles|blob:|data:image/);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);

  await menuButton.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar o menu" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
});

test("@spec:AC-437 os botões do menu fecham o menu e abrem os cheats, a lista de times ou saem da sala", async ({ browser }) => {
  const page = await enterCave(browser);
  const dialog = page.getByRole("dialog", { name: "Menu" });

  await (await openMenu(page)).getByRole("button", { name: "Cheats" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel("Cheats de teste")).toBeVisible();
  await page.getByLabel("Cheats de teste").getByRole("button", { name: "Fechar" }).click();

  await (await openMenu(page)).getByRole("button", { name: "Trocar de time" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(teamList(page)).toBeVisible();
  await expect(page.getByRole("region", { name: "Time Vermelho" })).toBeVisible();
  await teamList(page).click();

  await (await openMenu(page)).getByRole("button", { name: "Sair da sala" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toHaveCount(0);
  await expect(page.getByLabel("Seu nome")).toBeVisible();
});

test("@spec:AC-438 Esc fecha a loja, o inventário, o mapa, a lista de times ou o modo construção sem abrir o menu", async ({ browser }) => {
  const page = await enterCave(browser);
  const dialog = page.getByRole("dialog", { name: "Menu" });
  // Espera a tela se acomodar e confere que o menu continua fechado.
  const menuStaysClosed = async () => {
    await page.waitForTimeout(150);
    await expect(dialog).toHaveCount(0);
  };

  const cases: { open: () => Promise<unknown>; shown: Locator }[] = [
    // A loja pelo botão da barra: logo depois de a partida começar, a primeira tecla às vezes chega antes do teclado do jogo.
    { open: () => page.getByTitle("Loja (B)").click(), shown: page.getByRole("dialog", { name: "Loja" }) },
    { open: () => page.keyboard.press("Tab"), shown: page.getByRole("button", { name: "Fechar o inventário" }) },
    { open: () => page.keyboard.press("m"), shown: page.getByRole("button", { name: "Fechar o mapa" }) },
    { open: () => page.keyboard.press("c"), shown: page.locator("[data-build-bar]") },
    { open: async () => (await openMenu(page)).getByRole("button", { name: "Trocar de time" }).click(), shown: teamList(page) },
  ];
  for (const { open, shown } of cases) {
    await open();
    await expect(shown).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(shown).toHaveCount(0);
    await menuStaysClosed();
  }

  // Com tudo fechado, o próximo Esc abre o menu.
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
});
