import { dropFlag, FLAG_DROP_MS, grabFlag } from "@/app/game/ctf";
import { damagePlayer } from "@/app/game/health";
import { run, seconds, walk, type Scene } from "@/app/lib/tutorial/script";
import { HOMES, type World } from "@/app/lib/tutorial/world";

// Perto da porta da casa azul: os dois jogadores na frente da bandeira inimiga.
const inEnemyHouse = (w: World) => void w.place("eu", "vermelho", -2, 0);
const carrying = (w: World) => {
  inEnemyHouse(w);
  w.player("eu").exact = w.at(0, 0);
  w.player("eu").position = w.at(0, 0);
  grabFlag(w.cave, w.player("eu"), Date.now());
};

export const objetivo: Scene = {
  center: HOMES.vermelho,
  setup: (w) => void w.place("eu", "vermelho", 2, 0),
  steps: [
    { who: [0, 0], say: "São dois times. Cada um tem uma casa com uma bandeira dentro. Esta é a sua!" },
    { who: "eu", say: "Pegue a bandeira do inimigo e leve para a sua casa. Proteja a sua!" },
    { who: "eu", say: "Ganha o time que fizer primeiro os pontos combinados na sala." },
    { who: "eu", say: "Depois de um ponto, os blocos voltam e todos recomeçam na própria base." },
  ],
};

export const bandeira: Scene = {
  center: HOMES.azul,
  setup: inEnemyHouse,
  steps: [
    { who: "eu", say: "Entre pela porta da casa inimiga e chegue perto da bandeira.", acts: walk("eu", 1, 0, 300, 400) },
    { who: [0, 0], hints: true, say: "Aperte F para pegar. Encostar não basta!", setup: (w) => void w.place("eu", "vermelho", 0, 0), acts: run(2200, (w, now) => void grabFlag(w.cave, w.player("eu"), now)) },
    { who: "eu", say: "Com ela você não usa arma nem item. Peça cobertura ao time!", setup: carrying, acts: walk("eu", -1, 0, 300, 1200) },
    { who: "eu", say: "G solta a bandeira um pouco à frente, para passar a um parceiro.", setup: carrying, acts: run(1200, (w, now) => void dropFlag(w.cave, w.player("eu"), now)) },
    { who: "eu", say: `Se morrer com ela, a bandeira cai. Depois de ${seconds(FLAG_DROP_MS)} no chão, volta para casa.`, setup: carrying, acts: run(1200, (w) => void damagePlayer(w.cave, undefined, w.player("eu"), 999, { how: "mine" })) },
  ],
};
