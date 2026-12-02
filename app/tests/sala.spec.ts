import { expect, test, type Browser, type Page } from "@playwright/test";

// A sala é única e vive na memória do servidor: todos os testes dividem o
// mesmo estado. Rodam em série e cada um fecha seus navegadores (o que tira
// os jogadores da sala) para não interferir no próximo — sobretudo no de
// time cheio.
test.describe.configure({ mode: "serial" });

const pages: Page[] = [];

test.afterEach(async () => {
  await Promise.all(pages.splice(0).map((page) => page.context().close()));
});

function uniqueName(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

async function openPlayer(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  pages.push(page);
  await page.goto("/");
  return page;
}

async function join(page: Page, username: string, team: "Vermelho" | "Azul" = "Vermelho") {
  await page.getByLabel("Seu nome").fill(username);
  await page.getByRole("button", { name: `Entrar no ${team}` }).click();
}

async function joinPlayer(browser: Browser, username: string, team: "Vermelho" | "Azul" = "Vermelho"): Promise<Page> {
  const page = await openPlayer(browser);
  await join(page, username, team);
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  return page;
}

const teamList = (page: Page, team: "Vermelho" | "Azul") => page.getByRole("list", { name: `Time ${team}` });

// Quem já tem time vê a caverna: a lista de times fica atrás do botão (AC-030), dentro do menu do topo (be44).
const openTeams = async (page: Page) => {
  await page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Trocar de time" }).click();
};

test("@spec:AC-001 username válido entra na sala", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name, "Azul");
  await openTeams(page);
  await expect(teamList(page, "Azul")).toContainText(name);
});

test("@spec:AC-002 username inválido é recusado", async ({ browser }) => {
  const page = await openPlayer(browser);
  await page.getByLabel("Seu nome").fill("ab");
  await expect(page.getByRole("button", { name: "Entrar no Vermelho" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Entrar no Azul" })).toBeDisabled();
  await expect(page.getByRole("grid", { name: "Caverna" })).toHaveCount(0);
});

test("@spec:AC-003 username repetido é recusado", async ({ browser }) => {
  const name = uniqueName("mago");
  await joinPlayer(browser, name);
  const other = await openPlayer(browser);
  await join(other, name.toUpperCase());
  await expect(other.getByRole("main").getByRole("alert")).toHaveText("Este username já está em uso");
  await expect(other.getByRole("grid", { name: "Caverna" })).toHaveCount(0);
});

test("@spec:AC-004 jogador escolhe o time Vermelho", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name);
  await openTeams(page);
  await expect(teamList(page, "Vermelho")).toContainText(name);
});

test("@spec:AC-005 time cheio não aceita mais jogadores", async ({ browser }) => {
  let lastPlayer = await joinPlayer(browser, uniqueName("azul0"), "Azul");
  for (let i = 1; i < 5; i++) lastPlayer = await joinPlayer(browser, uniqueName(`azul${i}`), "Azul");
  await openTeams(lastPlayer);
  await expect(teamList(lastPlayer, "Azul").getByRole("listitem")).toHaveCount(5);
  await expect(lastPlayer.getByRole("button", { name: "Time Azul cheio" })).toBeDisabled();
  await expect(lastPlayer.getByRole("button", { name: "Entrar no Vermelho" })).toBeEnabled();
});

test("@spec:AC-006 jogador troca de time", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name);
  await openTeams(page);
  await expect(teamList(page, "Vermelho")).toContainText(name);
  await page.getByRole("button", { name: "Entrar no Azul" }).click();
  await openTeams(page);
  await expect(teamList(page, "Azul")).toContainText(name);
  await expect(teamList(page, "Vermelho")).not.toContainText(name);
});

test("@spec:AC-007 mudança de outro jogador aparece sem recarregar", async ({ browser }) => {
  const merlin = await joinPlayer(browser, uniqueName("merlin"));
  await openTeams(merlin);
  const morganaName = uniqueName("morgana");
  await joinPlayer(browser, morganaName, "Azul");
  await expect(teamList(merlin, "Azul")).toContainText(morganaName, { timeout: 2000 });
});

test("@spec:AC-008 jogador que sai libera vaga e username", async ({ browser }) => {
  const merlin = await joinPlayer(browser, uniqueName("merlin"));
  await openTeams(merlin);
  const morganaName = uniqueName("morgana");
  const morgana = await joinPlayer(browser, morganaName, "Azul");
  await expect(teamList(merlin, "Azul")).toContainText(morganaName);
  await morgana.context().close();
  await expect(teamList(merlin, "Azul")).not.toContainText(morganaName);
  await joinPlayer(browser, morganaName);
});

test("@spec:AC-121 campo de nome orienta o jogador", async ({ browser }) => {
  const page = await openPlayer(browser);
  await expect(page.getByRole("heading", { name: "Entrar na Sala" })).toBeVisible();
  await expect(page.getByLabel("Seu nome")).toHaveAttribute("placeholder", "Digite seu nome...");
  await expect(page.getByRole("region", { name: "Time Vermelho" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Time Azul" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Entrar no Vermelho" })).toBeDisabled();
  await page.getByLabel("Seu nome").focus();
  await expect(page.getByLabel("Seu nome")).toBeFocused();
});

test("@spec:AC-122 nome inválido não permite continuar", async ({ browser }) => {
  const page = await openPlayer(browser);
  const name = page.getByLabel("Seu nome");
  await name.fill("ab");
  await expect(page.getByRole("button", { name: "Entrar no Vermelho" })).toBeDisabled();
  await name.fill("  Merlin_7  ");
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  await openTeams(page);
  await expect(teamList(page, "Vermelho")).toContainText("Merlin_7");
});

test("@spec:AC-123 cartões destacam os times e mostram ocupação", async ({ browser }) => {
  const page = await openPlayer(browser);
  await expect(page.getByRole("heading", { name: "Entrar na Sala" })).toBeVisible();
  const red = page.getByRole("region", { name: "Time Vermelho" });
  const blue = page.getByRole("region", { name: "Time Azul" });
  await expect(red.getByText("0 jogadores")).toBeVisible();
  await expect(blue.getByText("0 jogadores")).toBeVisible();
  await expect.poll(() => red.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => blue.locator("img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(red.getByRole("button", { name: "Entrar no Vermelho" })).toBeVisible();
  await expect(blue.getByRole("button", { name: "Entrar no Azul" })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("@spec:AC-124 time cheio não parece selecionável", async ({ browser }) => {
  let page = await joinPlayer(browser, uniqueName("lotado0"), "Azul");
  for (let i = 1; i < 5; i++) page = await joinPlayer(browser, uniqueName(`lotado${i}`), "Azul");
  await openTeams(page);
  const blue = page.getByRole("region", { name: "Time Azul" });
  const red = page.getByRole("region", { name: "Time Vermelho" });
  await expect(blue.getByText("5 jogadores")).toBeVisible();
  await expect(blue.getByRole("button", { name: "Time Azul cheio" })).toBeDisabled();
  await expect(red.getByRole("button", { name: "Entrar no Vermelho" })).toBeEnabled();
});
