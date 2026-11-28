import { expect, test, type Browser, type Page } from "@playwright/test";

// Mesma sala única do be01: testes em série, cada um fecha seus navegadores.
// O servidor sobe com MAP_SEED fixo (playwright.config.ts), então a base
// vermelha é sempre a mesma: o jogador nasce no canto superior esquerdo dela.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const CENTER = { x: 10, y: 7 };

// O servidor ignora passos com menos de 100 ms entre si (AC-016): entre uma
// tecla e outra o teste espera um pouco mais que isso, como um jogador real.
const STEP_INTERVAL_MS = 150;

async function step(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

// Vira o boneco para `key` sem quebrar a parede da frente: com o soco na mão,
// encostar já quebraria (be06). Usa um espaço vazio da barra e volta ao soco.
async function turn(page: Page, key: string) {
  await step(page, "2");
  await step(page, key);
  await step(page, "1");
}

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);

async function enterCave(browser: Browser, team: "Vermelho" | "Azul" = "Vermelho"): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Username").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("button", { name: `Entrar no ${team}` }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

test("@spec:AC-009 escolher o time leva o jogador para a base do time", async ({ browser }) => {
  const page = await enterCave(browser, "Vermelho");
  await expect(cell(page, CENTER.x, CENTER.y).locator('[data-player="self"]')).toBeVisible();
  await expect(cell(page, CENTER.x, CENTER.y)).toHaveAttribute("data-cell", ".");
  await expect(page.locator('[data-cell="r"]')).toHaveCount(1);
  await expect(page.locator('[data-cell="b"]')).toHaveCount(0);
});

test("@spec:AC-012 andar para uma célula vazia", async ({ browser }) => {
  const page = await enterCave(browser);
  const flag = page.locator('[data-cell="r"]');
  const startX = Number(await flag.getAttribute("data-x"));
  const startY = Number(await flag.getAttribute("data-y"));

  // D anda para a direita: a janela acompanha o jogador, então a bandeira vai para a esquerda.
  await step(page, "d");
  await expect(flag).toHaveAttribute("data-x", String(startX - 1));
  // S anda para baixo (a seta ↓ faz o mesmo).
  await step(page, "ArrowDown");
  await expect(flag).toHaveAttribute("data-y", String(startY - 1));
  // A anda para a esquerda.
  await step(page, "a");
  await expect(flag).toHaveAttribute("data-x", String(startX));
  // W anda para cima.
  await step(page, "ArrowUp");
  await expect(flag).toHaveAttribute("data-y", String(startY));
});

test("@spec:AC-013 Espaço soca a parede para onde o boneco está virado", async ({ browser }) => {
  const page = await enterCave(browser);
  const above = cell(page, CENTER.x, CENTER.y - 1);
  await expect(above).toHaveAttribute("data-cell", "#");
  await expect(page.getByText("Pontos de construção: 0")).toBeVisible();

  // Só vira o boneco para a parede; quem quebra aqui é o Espaço.
  await turn(page, "w");
  await step(page, " ");

  await expect(above).toHaveAttribute("data-cell", ".");
  await expect(cell(page, CENTER.x, CENTER.y).locator('[data-player="self"]')).toBeVisible();
  await expect(page.getByText("Pontos de construção: 1")).toBeVisible();
});

test("@spec:AC-015 parede quebrada fica quebrada para todos", async ({ browser }) => {
  const puncher = await enterCave(browser);
  const watcher = await enterCave(browser);

  // O observador nasce na célula ao lado: a parede acima do soqueiro fica uma coluna à esquerda e uma linha acima.
  const wall = cell(watcher, CENTER.x - 1, CENTER.y - 1);
  await expect(wall).toHaveAttribute("data-cell", "#");

  await turn(puncher, "w");
  await step(puncher, " ");

  await expect(wall).toHaveAttribute("data-cell", ".", { timeout: 2000 });
});

test("@spec:AC-017 a tela mostra só a região ao redor do jogador", async ({ browser }) => {
  const page = await enterCave(browser);
  await expect(page.locator("[data-cell]")).toHaveCount(21 * 15);
  await expect(page.locator('[data-cell][data-y="0"]')).toHaveCount(21);
  await expect(page.locator('[data-cell][data-x="0"]')).toHaveCount(15);
  await expect(page.locator('[data-player="self"]')).toHaveCount(1);
  await expect(cell(page, CENTER.x, CENTER.y).locator('[data-player="self"]')).toBeVisible();
});

test("@spec:AC-020 seta aponta para a bandeira inimiga", async ({ browser }) => {
  const page = await enterCave(browser, "Vermelho");
  const arrow = page.getByRole("img", { name: "Seta para a bandeira inimiga" });
  // Base vermelha à esquerda, bandeira azul à direita: a seta aponta (quase) para a direita.
  const before = Number(await arrow.getAttribute("data-angle"));
  expect(Math.abs(before)).toBeLessThan(45);

  await step(page, "d");
  await expect(arrow).not.toHaveAttribute("data-angle", String(before));
});
