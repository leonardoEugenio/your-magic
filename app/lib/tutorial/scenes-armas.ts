import { BOW_DRAW, setDrawing } from "@/app/game/draw";
import { shopWeapon } from "@/app/lib/tutorial/numbers";
import { hit, hold, run, seconds, walk, type Scene } from "@/app/lib/tutorial/script";
import type { World } from "@/app/lib/tutorial/world";
import type { ShopItemId } from "@/app/types/shop";

const sword = shopWeapon("espada");
const axe = shopWeapon("machado");
const bow = shopWeapon("arco");

const duel = (item: ShopItemId, enemyAt: number) => (w: World) => {
  w.place("eu", "vermelho", -1, 0);
  w.place("Inimigo", "azul", enemyAt, 0);
  w.give("eu", item);
};

export const espada: Scene = {
  setup: duel("espada", 0),
  steps: [
    { who: "eu", say: `Espada: clique esquerdo ou Espaço dá um golpe de ${sword.playerDamage} de vida.`, acts: hit("eu", 700) },
    { who: "eu", say: "Golpes seguidos fazem um combo. Ela alcança um bloco e meio.", acts: hold("eu", 300, 4, 550) },
    { who: "eu", say: "Habilidade secundária: o DASH, no clique direito.", setup: duel("espada", 1), acts: hit("eu", 1600, 0, true) },
    { who: "eu", say: `Você dispara ${sword.dash} blocos, atravessa o inimigo, tira ${sword.dashPlayerDamage} e o empurra.`, setup: duel("espada", 1), acts: hit("eu", 900, 0, true) },
    { who: "eu", say: `O dash precisa de ${seconds(sword.dashCooldown ?? 0)} para voltar.` },
  ],
};

export const machado: Scene = {
  setup: duel("machado", 0),
  steps: [
    { who: "eu", say: `Machado: mais forte e mais lento, ${axe.playerDamage} de vida por golpe.`, acts: hold("eu", 600, 2, 1100) },
    { who: "eu", say: `Habilidade secundária: clique direito GIRA por ${seconds(axe.spin?.ms ?? 0)}.`, ms: 4200, setup: (w) => { w.place("Outro", "azul", -3, 0); }, acts: hit("eu", 600, 0, true) },
    { who: "eu", say: `O giro fere todos a até ${axe.spin?.range} blocos: ${axe.spin?.damage} a cada ${seconds(axe.spin?.everyMs ?? 0)}.`, ms: 4200, acts: hit("eu", 400, 0, true) },
    { who: "eu", say: "Girando você anda mais rápido, mas não pode golpear.", ms: 4200, acts: [...hit("eu", 200, 0, true), ...walk("eu", 1, 0, 500, 900), ...walk("eu", -1, 0, 1600, 900)] },
    { who: "eu", say: `Depois do giro, ${seconds(axe.spin?.cooldown ?? 0)} de espera. O machado não quebra blocos.` },
  ],
};

const [quick, half, full] = BOW_DRAW;
// Puxa a corda por `ms` e solta.
const shot = (from: number, ms: number) => [...run(from, (w, now) => void setDrawing(w.player("eu"), true, now)), ...hit("eu", from + ms)];

export const arco: Scene = {
  setup: duel("arco", 3),
  steps: [
    { who: "eu", say: `Arco: clique rápido atira a ${quick.range * 100}% do alcance.`, acts: hit("eu", 900) },
    { who: "eu", say: "Segure o clique para puxar a corda. Puxando, você anda devagar.", acts: [...run(300, (w, now) => void setDrawing(w.player("eu"), true, now)), ...walk("eu", 0, 1, 800, 600), ...walk("eu", 0, -1, 1700, 600), ...hit("eu", 2600)] },
    { who: "eu", say: `Meio puxado (${seconds(half.ms)}): alcance normal e flecha mais rápida.`, acts: shot(600, half.ms + 50) },
    { who: "eu", say: `No máximo (${seconds(full.ms)}), a mão treme: ${full.range * 100}% do alcance e mais rápida ainda.`, acts: shot(400, 1800) },
    { who: "eu", say: `Acerto: ${bow.playerDamage} de vida. A flecha volta em ${seconds(bow.reloadMs ?? 0)} por ${bow.ammo_cost} material.`, setup: (w) => { w.player("eu").points = 5; }, acts: [...shot(300, 700), ...shot(2000, 700)] },
  ],
};
