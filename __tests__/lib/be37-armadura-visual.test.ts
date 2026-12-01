import { buildView } from "@/app/game/vision";
import { shopItem } from "@/app/game/shop";
import { STEP_DISTANCE } from "@/app/game/body";
import { createSelfMotion, predictStep, speedOf } from "@/app/lib/self-prediction";
import { heroSheet, SHEETS } from "@/app/lib/sprites";
import { weaponArt } from "@/app/lib/weapon-art";
import type { CavePlayer } from "@/app/types/cave";
import type { ArmorStats } from "@/app/types/weapon";
import { place, setup } from "@/test-utils/cave-fixture";

// Armaduras de pedra na tela (be37): o corpo do boneco, os ícones, a vida máxima
// e a previsão do passo.

function wear(player: CavePlayer, id: "armadura-leve" | "armadura-media" | "armadura-pesada", stats: Partial<ArmorStats> = {}): void {
  const { weapon } = shopItem(id);
  player.armor = { weapon: { ...weapon, armor: { ...weapon.armor!, ...stats } }, progress: weapon.price, ammo: 0 };
}

describe("armadura no boneco (be37)", () => {
  it("@spec:AC-362 a visão manda o peso da armadura vestida e o corpo vem da folha de pedra do time", () => {
    const { cave, p1 } = setup();
    expect(buildView(cave, "p1").self.armor).toBeUndefined();
    expect(heroSheet("vermelho")).toBe(SHEETS.aventureiroVermelho);

    wear(p1, "armadura-pesada");
    const view = buildView(cave, "p1");
    expect(view.self.armor).toBe("pesada");
    expect(heroSheet("vermelho", "pesada").url).toBe("/sprites/personagens/armadura-pesada-vermelho.png");
    expect(heroSheet("azul", "leve").url).toBe("/sprites/personagens/armadura-leve-azul.png");

    // Mesmos quadros e animações do aventureiro, nos três pesos e nos dois times.
    const frames = Object.keys(SHEETS.aventureiroVermelho.frames).sort();
    for (const look of ["leve", "media", "pesada"] as const) {
      for (const team of ["vermelho", "azul"] as const) {
        expect(Object.keys(heroSheet(team, look).frames).sort()).toEqual(frames);
        expect(Object.keys(heroSheet(team, look).animations).sort()).toEqual(Object.keys(SHEETS.aventureiroVermelho.animations).sort());
      }
    }
  });

  it("@spec:AC-362 armadura só na mochila não muda o corpo", () => {
    const { cave, p1 } = setup();
    wear(p1, "armadura-media");
    p1.backpack[0] = p1.armor;
    p1.armor = null;
    expect(buildView(cave, "p1").self.armor).toBeUndefined();
  });

  it("@spec:AC-363 cada armadura tem o próprio ícone na folha de itens, diferente da marca do espaço vazio", () => {
    const frames = ["Armadura de Pedra Leve", "Armadura de Pedra Média", "Armadura de Pedra Pesada"].map((name) => weaponArt(name, "corpo_a_corpo")?.frame);
    expect(frames).toEqual(["armadura-leve", "armadura-media", "armadura-pesada"]);
    for (const frame of frames) expect(SHEETS.itens.frames[frame!]).toBeDefined();
    expect(new Set([...frames, "armadura-vazia"]).size).toBe(4);
  });

  it("@spec:AC-359 com vida extra a visão manda a vida máxima nova", () => {
    const { cave, p1 } = setup();
    wear(p1, "armadura-leve");
    expect(buildView(cave, "p1").self.maxHealth).toBeUndefined();

    wear(p1, "armadura-leve", { extraHealth: 25 });
    expect(buildView(cave, "p1").self.maxHealth).toBe(125);
  });

  it("@spec:AC-357 a tela prevê o passo com a velocidade da armadura, igual ao servidor", () => {
    const { cave, p1 } = setup();
    place(p1, 3, 3);
    expect(speedOf(buildView(cave, "p1"))).toBe(1);
    wear(p1, "armadura-leve");
    expect(speedOf(buildView(cave, "p1"))).toBe(1);

    wear(p1, "armadura-pesada");
    const view = buildView(cave, "p1");
    expect(speedOf(view)).toBeCloseTo(0.95);

    const motion = createSelfMotion();
    motion.ready = true;
    motion.to = { x: 3, y: 3 };
    predictStep(motion, 1, 0, () => false, 0, speedOf(view));
    expect(motion.to.x - 3).toBeCloseTo(STEP_DISTANCE * 0.95);
  });
});
