import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";

// Mesma sala e caverna únicas dos outros E2E: em série, cada teste fecha seus
// navegadores. MAP_SEED fixo: o vermelho nasce no canto da base, com parede acima.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

const STEP_INTERVAL_MS = 150;
const CENTER = { x: 10, y: 9 };

async function press(page: Page, key: string) {
  await page.waitForTimeout(STEP_INTERVAL_MS);
  await page.keyboard.press(key);
}

// Vira o boneco para `key` sem quebrar a parede da frente: com o soco na mão,
// encostar já quebraria (be06). Usa um espaço vazio da barra e volta ao soco.
async function turn(page: Page, key: string) {
  await press(page, "2");
  await press(page, key);
  await press(page, "1");
}

async function enterCave(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const self = (page: Page) => page.locator('[data-player="self"]');
const part = (page: Page, name: string) => self(page).locator(`[data-part="${name}"]`);
const cell = (page: Page, x: number, y: number) => page.locator(`[data-cell][data-x="${x}"][data-y="${y}"]`);

// Nomes das animações (CSS ou Web Animations) rodando agora no elemento.
function runningAnimations(locator: Locator): Promise<string[]> {
  return locator.evaluate((element) =>
    element.getAnimations().map((animation) => (animation as CSSAnimation).animationName ?? animation.id),
  );
}

test("@spec:AC-039 ciclo de caminhada enquanto anda", async ({ browser }) => {
  const page = await enterCave(browser);
  const leg = part(page, "leg").first();
  expect(await runningAnimations(leg)).toEqual([]);

  // Vai e volta várias vezes (como segurar a tecla): o ciclo não para entre um passo e outro.
  for (const key of ["d", "a", "d", "a"]) {
    await press(page, key);
    await expect(self(page)).toHaveAttribute("data-pose", "andando");
    // Pernas e tronco conferidos no mesmo instante: os dois animam juntos enquanto anda.
    await expect
      .poll(async () => [...(await runningAnimations(leg)), ...(await runningAnimations(part(page, "torso")))], { intervals: [10] })
      .toEqual(expect.arrayContaining(["sprite-leg-a", "sprite-bob"]));
  }

  await expect(self(page)).toHaveAttribute("data-pose", "parado", { timeout: 1000 });
  expect(await runningAnimations(leg)).toEqual([]);
});

test("@spec:AC-040 o soco vai e volta até a célula da frente", async ({ browser }) => {
  const page = await enterCave(browser);
  const arm = part(page, "arm-weapon");
  await expect(self(page)).toHaveAttribute("data-facing", "right");
  // Alcance do golpe: uma célula inteira (20 unidades do desenho) para a direita.
  await expect(arm).toHaveCSS("--reach-x", "20");
  await expect(arm).toHaveCSS("--reach-y", "0");

  await press(page, " ");
  await expect(self(page)).toHaveAttribute("data-pose", "batendo");
  await expect.poll(() => runningAnimations(arm)).toContain("sprite-punch");
  expect(await runningAnimations(part(page, "fist"))).toContain("sprite-fist");
  const duration = await arm.evaluate((element) => element.getAnimations()[0]?.effect?.getTiming().duration);
  expect(duration).toBe(200);

  await expect(self(page)).toHaveAttribute("data-pose", "parado", { timeout: 1000 });
  expect(await runningAnimations(arm)).toEqual([]);
});

test("@spec:AC-042 um desenho por direção", async ({ browser }) => {
  const page = await enterCave(browser);
  const above = cell(page, CENTER.x, CENTER.y - 1);
  await expect(above).toHaveAttribute("data-cell", "#");

  // Direita (nasce assim): perfil com um olho, boca e nariz à direita do corpo.
  await expect(part(page, "eye")).toHaveCount(1);
  await expect(part(page, "mouth")).toHaveCount(1);
  expect(Number(await part(page, "nose").getAttribute("x"))).toBeGreaterThanOrEqual(16);

  // Cima (só vira, sem quebrar a parede): costas, sem rosto.
  await turn(page, "w");
  await expect(self(page)).toHaveAttribute("data-facing", "up");
  await expect(part(page, "eye")).toHaveCount(0);
  await expect(part(page, "mouth")).toHaveCount(0);
  await expect(part(page, "nose")).toHaveCount(0);

  // Baixo: de frente, dois olhos e boca, sem nariz de perfil.
  await press(page, "s");
  await expect(self(page)).toHaveAttribute("data-facing", "down");
  await expect(part(page, "eye")).toHaveCount(2);
  await expect(part(page, "mouth")).toHaveCount(1);
  await expect(part(page, "nose")).toHaveCount(0);

  // Esquerda: perfil com o nariz à esquerda do corpo.
  await press(page, "a");
  await expect(self(page)).toHaveAttribute("data-facing", "left");
  await expect(part(page, "eye")).toHaveCount(1);
  expect(Number(await part(page, "nose").getAttribute("x"))).toBeLessThanOrEqual(4);
});
