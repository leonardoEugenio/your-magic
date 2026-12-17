import { detonate } from "@/app/game/charge";
import { MINE_COUNT, MINE_RADIUS } from "@/app/game/map";
import { reload } from "@/app/game/projectile";
import { explodeMine } from "@/app/game/landmine";
import { shopWeapon } from "@/app/lib/tutorial/numbers";
import { aim, hit, hold, run, walk, type Scene } from "@/app/lib/tutorial/script";
import type { World } from "@/app/lib/tutorial/world";
import type { ShopItemId } from "@/app/types/shop";

const pistol = shopWeapon("pistola");
const shotgun = shopWeapon("shotgun");
const sniper = shopWeapon("sniper");
const c4 = shopWeapon("c4");

const range = (item: ShopItemId, enemyAt: number) => (w: World) => {
  w.place("eu", "vermelho", -2, 0);
  w.place("Inimigo", "azul", enemyAt, 0);
  w.give("eu", item);
};

export const tiro: Scene = {
  setup: range("pistola", 3),
  steps: [
    { who: "eu", say: "Mire com o mouse e atire com clique ou Espaço. Segurando, atira sem parar.", acts: hold("eu", 500, 4, 500) },
    { who: "eu", say: `Pistola: ${pistol.playerDamage} por bala. Parede para o tiro, e tiro não quebra bloco.`, setup: (w) => { for (let y = -1; y <= 1; y++) w.block(1, y, "#"); }, acts: hold("eu", 600, 3, 600) },
    { who: "eu", say: `Shotgun: vários chumbos. Colado, até ${shotgun.pellets?.near} de vida.`, setup: range("shotgun", 0), acts: hit("eu", 900) },
    { who: "eu", say: `Sniper: ${sniper.playerDamage} de vida e vai muito longe. Andando, a bala espalha.`, setup: range("sniper", 4), acts: hit("eu", 900) },
    { who: "eu", say: "Recarregue com R. Armas de fogo gastam munição, comprada na loja.", setup: (w) => { const me = w.player("eu"); me.ammoStock.leve = 12; me.slots[0]!.ammo = 1; }, acts: [...hit("eu", 400), ...run(1500, (w, now) => void reload(w.cave, "eu", now)), ...hit("eu", 2500)] },
  ],
};

export const luneta: Scene = {
  setup: range("sniper", 4),
  steps: [
    { who: "eu", say: "Habilidade secundária das armas de fogo: segure o clique direito para mirar.", acts: aim("eu", 900, true) },
    { who: "eu", say: "Sniper: a tela se afasta e um laser, só seu, mostra onde o tiro vai.", acts: [...aim("eu", 0, true), ...hit("eu", 1800)] },
    { who: "eu", say: "Mirando você anda a 1/3 da velocidade. A pistola afasta um pouco a tela.", setup: range("pistola", 4), acts: [...aim("eu", 0, true), ...walk("eu", 0, 1, 600, 800), ...walk("eu", 0, -1, 1700, 800)] },
    { who: "eu", say: "Na shotgun, mirar aproxima a tela e o tiro bate mais forte.", setup: range("shotgun", 0), acts: [...aim("eu", 300, true), ...hit("eu", 1600)] },
    { who: "eu", say: "O binóculo não ataca: serve para ver ainda mais longe.", setup: range("binoculo", 4), acts: aim("eu", 600, true) },
  ],
};

const bomb = (w: World) => {
  w.place("eu", "vermelho", 0, 0);
  w.place("Inimigo", "azul", 3, 0);
  w.give("eu", "c4");
};

export const explosivos: Scene = {
  setup: bomb,
  steps: [
    { who: "eu", say: "Com o C4 na mão, Espaço planta um no chão.", acts: hit("eu", 900) },
    { who: "eu", say: "Afaste-se e aperte F para detonar. A explosão também fere você!", acts: [...hit("eu", 200), ...walk("eu", -1, 0, 600, 900), ...run(2100, (w, now) => void detonate(w.cave, "eu", now))] },
    { who: "eu", say: `Ele fere, empurra e derruba muro. São ${c4.ammo_capacity} por carga.`, setup: (w) => { w.place("Inimigo", "azul", 2, 0); }, acts: [...hit("eu", 200), ...walk("eu", -1, 0, 500, 900), ...run(1800, (w, now) => void detonate(w.cave, "eu", now))] },
    { who: "eu", say: `Perto da mineradora há ${MINE_COUNT} minas disfarçadas de bloco escuro. Quebrar uma explode ${MINE_RADIUS} blocos em volta!`, ms: 4000, setup: (w) => w.block(3, 2, "m"), acts: run(1800, (w, now) => { w.block(3, 2, "."); explodeMine(w.cave, w.at(3, 2), now); }) },
  ],
};
