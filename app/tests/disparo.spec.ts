import { expect, test, type Browser, type Page } from "@playwright/test";

// Disparo, munição e forja (be08) com a IA falsa do servidor de testes.
// "arco" vira arma de distância (alcance 2, 2 tiros, recarga de 1 ponto),
// "picareta" ganha raio de impacto 2. Com MAP_SEED 1 o vermelho nasce com uma
// coluna de paredes logo acima. Cada "w" contra a parede quebra (golpe
// automático do soco) e o "w" seguinte anda para a célula aberta.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const CENTER = { x: 10, y: 7 };
const STEP_INTERVAL_MS = 250;

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);
const slot = (page: Page, number: number) => page.getByRole("list", { name: "Barra de armas" }).locator(`[data-slot="${number}"]`);
const points = (page: Page, value: number) => page.getByText(`Pontos de matéria: ${value}`, { exact: true });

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

// Cava para cima com o soco até juntar `total` pontos de matéria.
async function digUp(page: Page, total: number) {
  for (let broken = 1; broken <= total; broken++) {
    if (broken > 1) await press(page, "w");
    await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");
    await press(page, "w");
    await expect(points(page, broken)).toBeVisible();
  }
}

async function forge(page: Page, prompt: string) {
  await page.getByLabel("Descreva sua arma").fill(prompt);
  await page.getByRole("button", { name: "Criar arma" }).click();
}

test("@spec:AC-073 @spec:AC-074 @spec:AC-078 @spec:AC-079 @spec:AC-080 o arco dispara, quebra a parede, gasta munição e R recarrega", async ({ browser }) => {
  test.setTimeout(60_000);
  const page = await enterCave(browser);
  await digUp(page, 6);
  await forge(page, "arco");
  await expect(slot(page, 2)).toHaveAttribute("data-selected", "true");
  await expect(slot(page, 2).locator("[data-ammo]")).toHaveText("2/2");
  await expect(points(page, 0)).toBeVisible();
  const target = cell(page, CENTER.x, CENTER.y - 2);
  await expect(target).toHaveAttribute("data-cell", "#");

  // 1º tiro: o projétil aparece voando e quebra a parede a 2 células.
  await press(page, " ");
  await expect(page.locator("[data-projectile]")).toHaveCount(1);
  await expect(target).toHaveAttribute("data-cell", ".");
  await expect(points(page, 1)).toBeVisible();
  await expect(slot(page, 2).locator("[data-ammo]")).toHaveText("1/2");

  // 2º tiro esvazia a carga; o 3º não sai e a tela avisa como recarregar.
  await press(page, " ");
  await expect(slot(page, 2).locator("[data-ammo]")).toHaveText("0/2");
  await press(page, " ");
  await expect(page.getByText("Sem munição — aperte R (1 ponto de matéria)")).toBeVisible();

  await press(page, "r");
  await expect(slot(page, 2).locator("[data-ammo]")).toHaveText("2/2");
  await expect(points(page, 0)).toBeVisible();
});

test("@spec:AC-083 @spec:AC-084 a forja mostra Criando… e depois a arma em construção no lugar do campo", async ({ browser }) => {
  const page = await enterCave(browser);

  await forge(page, "lança 3");

  await expect(page.getByRole("progressbar", { name: "Criando “lança 3”…" })).toBeVisible();
  const building = page.getByRole("form", { name: "Forja" }).getByRole("progressbar", { name: "Arma lança 3 0/3" });
  await expect(building).toBeVisible();
  await expect(page.getByLabel("Descreva sua arma")).toHaveCount(0);

  await press(page, "w");
  await expect(page.getByRole("form", { name: "Forja" }).getByRole("progressbar", { name: "Arma lança 3 1/3" })).toBeVisible();
});

test("@spec:AC-085 a picareta quebra um quadrado de paredes de uma vez", async ({ browser }) => {
  test.setTimeout(60_000);
  const page = await enterCave(browser);
  await digUp(page, 4);
  await forge(page, "picareta");
  await expect(slot(page, 2)).toHaveAttribute("data-selected", "true");
  await expect(points(page, 0)).toBeVisible();
  // A parede logo acima já foi cavada: o primeiro "w" anda até ela.
  await press(page, "w");
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", "#");

  await press(page, "w");

  // Raio 2 em volta da parede logo acima: as paredes vizinhas também quebram.
  await expect(cell(page, CENTER.x, CENTER.y - 1)).toHaveAttribute("data-cell", ".");
  await expect(cell(page, CENTER.x + 1, CENTER.y - 2)).toHaveAttribute("data-cell", ".");
  await expect(cell(page, CENTER.x, CENTER.y - 3)).toHaveAttribute("data-cell", ".");
  await expect(page.getByText(/Pontos de matéria: (\d{2}|[5-9])$/)).toBeVisible();
});
