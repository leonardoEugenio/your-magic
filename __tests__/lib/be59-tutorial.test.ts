import { buildStep } from "@/app/hooks/use-tutorial-arena";
import { stepCave } from "@/app/game/step-cave";
import { buildView } from "@/app/game/vision";
import { GRAVE_LIFE_MS, LOOT_MS } from "@/app/game/grave";
import { SHOP_ITEMS } from "@/app/game/shop-catalog";
import { TUTORIAL_PAGES } from "@/app/lib/tutorial/pages";
import { DEFAULT_STEP_MS, lines, TICK_MS } from "@/app/lib/tutorial/script";

const sceneOf = (tab: string) => TUTORIAL_PAGES.find((page) => page.tab === tab)!.scene;
const textOf = (tab: string) => sceneOf(tab).steps.map((step) => step.say).join(" ");

// Roda o passo inteiro com o relógio de mentira, como a tela faz.
function play(tab: string, index: number) {
  const scene = sceneOf(tab);
  const step = scene.steps[index];
  const world = buildStep(scene, step);
  const pending = [...(step.acts ?? [])].sort((a, b) => a.at - b.at);
  for (let time = 0; time <= (step.ms ?? DEFAULT_STEP_MS); time += TICK_MS) {
    jest.advanceTimersByTime(TICK_MS);
    while (pending.length > 0 && pending[0].at <= time) pending.shift()!.run(world, Date.now());
    stepCave(world.cave, Date.now);
  }
  return world;
}

describe("be59: tutorial do manual", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-547 há uma cena para cada regra, e todo passo roda no motor do jogo", () => {
    expect(TUTORIAL_PAGES.map((page) => page.tab)).toEqual(["Objetivo", "Minerar", "Loja", "Espada", "Machado", "Arco", "Tiro", "Mira", "C4", "Vida", "Base", "Torre", "Mineradora", "Bandeira", "Lápide", "Visão"]);
    for (const { tab, scene } of TUTORIAL_PAGES) {
      scene.steps.forEach((step, index) => {
        const world = play(tab, index);
        if (typeof step.who === "string") expect(world.cave.players.has(step.who)).toBe(true);
      });
    }
  });

  it("@spec:AC-547 as ações das cenas acontecem de verdade no jogo", () => {
    expect(play("Espada", 0).player("Inimigo").health).toBeLessThan(100);
    expect(play("Espada", 3).player("eu").dashes).toBe(1);
    expect(play("Tiro", 0).player("Inimigo").health).toBeLessThan(100);
    expect(play("Arco", 4).player("Inimigo").health).toBeLessThan(100);
    expect(play("Minerar", 1).player("eu").points).toBeGreaterThan(0);
    expect(play("Bandeira", 1).player("eu").carrying).toBe("azul");
    expect(play("Base", 1).cave.structures.size).toBeGreaterThan(play("Base", 0).cave.structures.size);
    expect(play("Mineradora", 2).cave.miner?.battery).not.toBeNull();
    expect(buildView(play("Mineradora", 2).cave, "eu").miner?.on).toBe(true);
    expect(play("Lápide", 3).player("eu").points).toBeGreaterThan(0);
  });

  it("@spec:AC-548 o texto do balão quebra em linhas curtas sem perder palavras", () => {
    const text = textOf("Vida");
    expect(lines(text).split("\n").every((line) => line.length <= 30)).toBe(true);
    expect(lines(text).replaceAll("\n", " ")).toBe(text);
  });

  it("@spec:AC-549 os balões trazem os valores das regras do jogo", () => {
    const sword = SHOP_ITEMS.find((item) => item.id === "espada")!.weapon;
    expect(textOf("Espada")).toContain(`golpe de ${sword.playerDamage} de vida`);
    expect(textOf("Espada")).toContain(`tira ${sword.dashPlayerDamage}`);
    expect(textOf("Lápide")).toContain(`${LOOT_MS / 1000} s para saquear`);
    expect(textOf("Lápide")).toContain(`some ${GRAVE_LIFE_MS / 1000} s depois`);
  });
});
