import { spawnPlayer } from "@/app/game/cave";
import { placeBattery, stepMiner } from "@/app/game/miner";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { Cave, CavePlayer } from "@/app/types/cave";
import { place } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// be51: o evento da mineradora ligado, para os testes.
export const T0 = 1000;
export const kill = (player: CavePlayer) => {
  player.dead = { cause: { how: "c4" }, until: Infinity };
};
export const codes = (cave: Cave) => cave.notices.map(({ code, team, playerId }) => ({ code, ...(team && { team }), ...(playerId && { playerId }) }));

// p1 (vermelho) encaixa a bateria em T0; p2 é aliado e p3 inimigo, os dois longe do círculo.
export function started() {
  const { cave, p1 } = inNoMansLand();
  const p2 = spawnPlayer(cave, "p2", "ana", "vermelho");
  const p3 = spawnPlayer(cave, "p3", "bruno", "azul");
  place(p2, 40, 4);
  place(p3, 80, 4);
  place(p1, 60, 6);
  p1.slots[1] = { weapon: { ...STARTING_PUNCH, name: "Bateria", battery: true }, progress: 0, ammo: 0 };
  if (placeBattery(cave, p1, T0) !== "placed") throw new Error("a bateria não encaixou");
  stepMiner(cave, T0);
  return { cave, p1, p2, p3 };
}

