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

async function join(page: Page, username: string) {
  await page.getByLabel("Username").fill(username);
  await page.getByRole("button", { name: "Entrar" }).click();
}

async function joinPlayer(browser: Browser, username: string): Promise<Page> {
  const page = await openPlayer(browser);
  await join(page, username);
  await expect(page.getByRole("list", { name: "Sem time" })).toContainText(username);
  return page;
}

const teamList = (page: Page, team: "Vermelho" | "Azul") => page.getByRole("list", { name: `Time ${team}` });

// Quem já tem time vê a caverna: a lista de times fica atrás do botão (AC-030).
const openTeams = (page: Page) => page.getByRole("button", { name: "Trocar de time" }).click();

test("@spec:AC-001 username válido entra na sala", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name);
  await expect(page.getByRole("heading", { name: "Sala" })).toBeVisible();
});

test("@spec:AC-002 username inválido é recusado", async ({ browser }) => {
  const page = await openPlayer(browser);
  await join(page, "ab");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Username deve ter de 3 a 16 caracteres (letras, números ou _)");
  await expect(page.getByRole("heading", { name: "Sala" })).toHaveCount(0);
});

test("@spec:AC-003 username repetido é recusado", async ({ browser }) => {
  const name = uniqueName("mago");
  await joinPlayer(browser, name);
  const other = await openPlayer(browser);
  await join(other, name.toUpperCase());
  await expect(other.getByRole("main").getByRole("alert")).toHaveText("Este username já está em uso");
  await expect(other.getByRole("heading", { name: "Sala" })).toHaveCount(0);
});

test("@spec:AC-004 jogador escolhe o time Vermelho", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await openTeams(page);
  await expect(teamList(page, "Vermelho")).toContainText(name);
  await expect(page.getByRole("list", { name: "Sem time" })).not.toContainText(name);
});

test("@spec:AC-005 time cheio não aceita mais jogadores", async ({ browser }) => {
  for (let i = 0; i < 5; i++) {
    const page = await joinPlayer(browser, uniqueName(`azul${i}`));
    await page.getByRole("button", { name: "Entrar no Azul" }).click();
  }
  const name = uniqueName("sexto");
  const late = await joinPlayer(browser, name);
  await expect(teamList(late, "Azul").getByRole("listitem")).toHaveCount(5);
  await late.getByRole("button", { name: "Entrar no Azul" }).click();
  await expect(late.getByRole("main").getByRole("alert")).toHaveText("Time cheio");
  await expect(late.getByRole("list", { name: "Sem time" })).toContainText(name);
});

test("@spec:AC-006 jogador troca de time", async ({ browser }) => {
  const name = uniqueName("mago");
  const page = await joinPlayer(browser, name);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await openTeams(page);
  await expect(teamList(page, "Vermelho")).toContainText(name);
  await page.getByRole("button", { name: "Entrar no Azul" }).click();
  await openTeams(page);
  await expect(teamList(page, "Azul")).toContainText(name);
  await expect(teamList(page, "Vermelho")).not.toContainText(name);
});

test("@spec:AC-007 mudança de outro jogador aparece sem recarregar", async ({ browser }) => {
  const merlin = await joinPlayer(browser, uniqueName("merlin"));
  const morganaName = uniqueName("morgana");
  const morgana = await joinPlayer(browser, morganaName);
  await morgana.getByRole("button", { name: "Entrar no Azul" }).click();
  await expect(teamList(merlin, "Azul")).toContainText(morganaName, { timeout: 2000 });
});

test("@spec:AC-008 jogador que sai libera vaga e username", async ({ browser }) => {
  const merlin = await joinPlayer(browser, uniqueName("merlin"));
  const morganaName = uniqueName("morgana");
  const morgana = await joinPlayer(browser, morganaName);
  await morgana.getByRole("button", { name: "Entrar no Azul" }).click();
  await expect(teamList(merlin, "Azul")).toContainText(morganaName);
  await morgana.context().close();
  await expect(teamList(merlin, "Azul")).not.toContainText(morganaName);
  await joinPlayer(browser, morganaName);
});
