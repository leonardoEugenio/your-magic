import { DOCK_REACH, placeBattery } from "@/app/game/miner";
import { dockPoint } from "@/app/game/scrap-yard";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";

// be44 (tecla F): encaixar a bateria na mineradora. A bateria vale em qualquer espaço da barra ou da
// mochila (ASM-316); quem confere o alcance, liga a mineradora e avisa os times é placeBattery (miner.ts).

type BagRef = { list: "slots" | "backpack"; index: number };

// Onde está a primeira bateria do jogador (barra antes da mochila).
function batteryInBag(player: CavePlayer): BagRef | undefined {
  for (const list of ["slots", "backpack"] as const) {
    const index = player[list].findIndex((slot) => slot?.weapon.battery === true);
    if (index >= 0) return { list, index };
  }
  return undefined;
}

// O encaixe que o jogador alcança agora com uma bateria no inventário, numa mineradora desligada (ASM-317:
// ligada, não há o que encaixar). Devolve a célula do encaixe (o balão do F fica em cima dela).
export function batteryDockInReach(cave: Cave, player: CavePlayer): Position | undefined {
  const miner = cave.miner;
  if (!miner || miner.battery || player.dead || player.floor !== 0 || !batteryInBag(player)) return undefined;
  const dock = dockPoint(miner.position);
  if (Math.hypot(player.exact.x - dock.x, player.exact.y - dock.y) > DOCK_REACH) return undefined;
  return { x: Math.floor(dock.x), y: Math.floor(dock.y) };
}

// F perto do encaixe: encaixa a bateria e tira ela do inventário. Devolve true se ligou a mineradora.
export function dockBattery(cave: Cave, player: CavePlayer, now: number): boolean {
  const bag = batteryInBag(player);
  if (!bag || !batteryDockInReach(cave, player)) return false;
  if (placeBattery(cave, player, now) !== "placed") return false;
  player[bag.list][bag.index] = null;
  return true;
}
