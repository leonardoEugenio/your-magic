import { STONE_ARMORS } from "@/app/game/armor-catalog";
import { GRAVE_LIFE_MS, LOOT_MS, startLooting } from "@/app/game/grave";
import { damagePlayer, RESPAWN_MS } from "@/app/game/health";
import { drinkPotion, healAlly } from "@/app/game/potion";
import { shopWeapon } from "@/app/lib/tutorial/numbers";
import { run, seconds, walk, type Scene } from "@/app/lib/tutorial/script";
import type { World } from "@/app/lib/tutorial/world";

const [small, medium, large] = [shopWeapon("pocao-vida-pequena"), shopWeapon("pocao-vida-media"), shopWeapon("pocao-vida-grande")];
const absorption = STONE_ARMORS.map(({ weapon }) => `${weapon.armor?.absorption}%`).join(", ");

const hurt = (w: World) => {
  w.place("eu", "vermelho", 0, 0).health = 40;
  w.place("Parceiro", "vermelho", 2, 0).health = 40;
  w.give("eu", "pocao-vida-media");
};

export const vida: Scene = {
  setup: hurt,
  steps: [
    { who: "eu", say: `Poções curam ${small.potion?.health}, ${medium.potion?.health} ou ${large.potion?.health} de vida e servem uma vez.` },
    { who: "eu", say: `Com a poção na mão, clique para beber. Leva ${seconds(small.potion?.applyMs ?? 0)}.`, acts: run(900, (w, now) => void drinkPotion(w.cave, w.player("eu"), now)) },
    { who: "eu", hints: true, say: "F perto de um aliado ferido cura ele.", acts: [...walk("eu", 1, 0, 300, 200), ...run(2200, (w, now) => void healAlly(w.cave, w.player("eu"), now))] },
    { who: "eu", say: `Armadura vai no espaço dela (Tab) e absorve ${absorption} do dano.`, setup: (w) => { w.player("eu").armor = { weapon: shopWeapon("armadura-pesada"), progress: 0, ammo: 0 }; } },
    { who: "eu", say: "As armaduras mais pesadas deixam você mais lento.", setup: (w) => { w.player("eu").armor = { weapon: shopWeapon("armadura-pesada"), progress: 0, ammo: 0 }; }, acts: [...walk("eu", -1, 0, 300, 900), ...walk("eu", 1, 0, 1500, 900)] },
  ],
};

const kill = (w: World, id: string) => void damagePlayer(w.cave, undefined, w.player(id), 999, { how: "mine" });
// O parceiro caiu há pouco: a lápide dele está no chão com as coisas.
const grave = (w: World) => {
  w.place("eu", "vermelho", -2, 0);
  w.place("Parceiro", "vermelho", 0, 0).points = 30;
  w.give("Parceiro", "espada");
  kill(w, "Parceiro");
  w.cave.players.delete("Parceiro");
};
const loot = [...walk("eu", 1, 0, 200, 300), ...run(900, (w: World, now: number) => void startLooting(w.cave, w.player("eu"), now))];

export const lapide: Scene = {
  setup: grave,
  steps: [
    { who: [0, 0], say: "Vida zerada: você cai onde estava.", setup: (w) => { w.cave.graves = []; w.place("Parceiro", "vermelho", 0, 0); w.give("Parceiro", "espada"); }, acts: run(1200, (w) => kill(w, "Parceiro")) },
    { who: [0, 0], say: "No lugar fica uma lápide com o que você perdeu." },
    { who: [0, 0], say: "Quem cria a sala escolhe a perda: tudo, só uma parte (%) ou nada." },
    { who: "eu", hints: true, lift: 3.3, say: `Qualquer um aperta F e fica perto por ${seconds(LOOT_MS)} para saquear.`, ms: 5000, acts: loot },
    { who: "eu", lift: 3, say: "Os materiais vêm na hora; os itens você arrasta para a sua mochila.", ms: 5000, acts: loot },
    { who: [0, 0], say: `A lápide some ${seconds(GRAVE_LIFE_MS)} depois. Corra para recuperar as suas coisas!` },
    { who: "eu", say: `Depois de ${seconds(RESPAWN_MS)}, aperte Espaço para renascer na base com a vida cheia.` },
  ],
};

const walls = (w: World) => {
  w.place("eu", "vermelho", -1, 0);
  for (let y = -3; y <= 2; y++) w.block(1, y, "#");
  w.place("Inimigo", "azul", 4, 0);
};

export const visao: Scene = {
  setup: walls,
  steps: [
    { who: "eu", say: "Você só vê o que o seu boneco alcança com os olhos. O resto é sombra." },
    { who: "eu", say: "Paredes tapam a visão: atrás delas pode ter inimigo escondido." },
    { who: "eu", say: "Contorne e explore! O que você já viu fica na penumbra.", ms: 5000, acts: [...walk("eu", 0, 1, 300, 800), ...walk("eu", 1, 0, 1200, 800), ...walk("eu", -1, 0, 2600, 800)] },
    { who: "eu", say: "Aperte M para ver o mapa do que já descobriu." },
  ],
};
