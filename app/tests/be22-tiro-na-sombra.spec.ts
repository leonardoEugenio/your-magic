import { expect, test } from "@playwright/test";

// be22 (US-078): quem atirou vê o próprio tiro por cima da sombra até ele parar.

test("@spec:AC-256 o tiro de quem disparou fica por cima da sombra, até parar", async ({ browser }) => {
  test.setTimeout(60_000);
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto("/");
  await page.getByLabel("Seu nome").fill(`mago_${Math.random().toString(36).slice(2, 8)}`);
  await page.getByRole("button", { name: "Entrar no Vermelho" }).click();
  await expect(page.getByRole("grid", { name: "Caverna" })).toBeVisible();
  await expect(page.locator("[data-shadow]")).toHaveAttribute("data-shadow", "on");

  // Matéria infinita e munição infinita, Pistola comprada na loja.
  // Os cheats ficam no menu do topo (be44).
  await page.locator('[data-hud="top"]').getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Cheats" }).click();
  const cheats = page.getByRole("dialog", { name: "Cheats de teste" }).or(page.getByLabel("Cheats de teste"));
  await cheats.getByText("Matéria infinita").click();
  await cheats.getByText("Munição infinita").click();
  await page.getByRole("button", { name: "Fechar" }).click();
  // be44: a loja abre com F perto dela (o jogador nasce colado na loja da casa).
  await expect(page.locator('[data-hud="interact-hint"] [data-line]')).toBeVisible();
  await page.keyboard.press("f");
  await page.getByRole("listitem", { name: "Pistola" }).getByRole("button").click();
  await page.keyboard.press("Escape");

  // Sai da casa pela porta (à direita, 3 células abaixo de onde nasce) para o escuro.
  for (const [key, ms] of [["s", 700], ["d", 2200]] as const) {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  }
  await page.waitForTimeout(300);

  // Mira para a direita.
  const frame = page.locator("[data-cave-frame]");
  const box = (await frame.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.95, box.y + box.height / 2);

  // Dispara e, a cada quadro do navegador enquanto o tiro voa, confere que o
  // centro do desenho é o próprio tiro (nada por cima) e que ele está visível.
  // Até 3 tiros: se o boneco não saiu da casa, o tiro para na parede na hora.
  let samples: { hit: boolean; visible: boolean }[] = [];
  for (let attempt = 0; attempt < 3 && samples.length < 3; attempt++) {
    const sampling = page.evaluate(sampleShots);
    await page.keyboard.press(" ");
    samples = await sampling;
    await page.waitForTimeout(200);
  }
  expect(samples.length).toBeGreaterThanOrEqual(3);
  for (const sample of samples) expect(sample).toEqual({ hit: true, visible: true });
  await page.context().close();
});

// Roda no navegador por 1,5 s: mede o tiro em cada quadro em que ele existe.
function sampleShots(): Promise<{ hit: boolean; visible: boolean }[]> {
  return new Promise((resolve) => {
    const samples: { hit: boolean; visible: boolean }[] = [];
    const end = performance.now() + 1500;
    const measure = () => {
      const el = document.querySelector<HTMLElement>("[data-projectile]");
      if (el) {
        // O tiro não recebe clique (pointer-events: none): liga só para medir o que está por cima.
        const chain: HTMLElement[] = [];
        for (let node: HTMLElement | null = el; node; node = node.parentElement) chain.push(node);
        const before = chain.map((node) => node.style.pointerEvents);
        chain.forEach((node) => (node.style.pointerEvents = "auto"));
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        chain.forEach((node, i) => (node.style.pointerEvents = before[i]));
        const style = getComputedStyle(el);
        samples.push({ hit: hit === el, visible: r.width > 0 && style.visibility !== "hidden" && Number(style.opacity) > 0 });
      }
      if (performance.now() < end) requestAnimationFrame(measure);
      else resolve(samples);
    };
    requestAnimationFrame(measure);
  });
}
