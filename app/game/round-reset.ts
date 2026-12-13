import { setCell } from "@/app/game/grid";
import { respawnPlayer } from "@/app/game/health";
import { clearYard } from "@/app/game/house";
import { generateMap } from "@/app/game/map";
import { forgetMemories } from "@/app/game/player-memory";
import { findSpawn } from "@/app/game/spawn";
import type { Cave, CavePlayer } from "@/app/types/cave";

// be57: depois de um ponto que não encerra a partida, a rodada recomeça: o que foi minerado volta, as
// construções ficam e todos vão para a própria base. be62: o minério e a mineradora são sorteados de novo e
// ninguém lembra do mapa; ficam só os itens, os pontos e as construções. Lógica pura.

// Separa os sorteios de uma rodada para a outra, a partir da semente da partida.
const ROUND_SEED_STEP = 0x9e3779b1;

export function resetRound(cave: Cave): void {
  cave.map.resets = (cave.map.resets ?? 0) + 1;
  shuffleResources(cave);
  restoreCells(cave);
  forgetMemories(cave);
  cave.projectiles = [];
  for (const player of cave.players.values()) {
    // be47: o espantalho de teste não sai do lugar.
    if (!player.dummy) sendToBase(cave, player);
  }
}

// be62: minério e mineradora em lugares novos (os bolsões são os mesmos). A mineradora volta desligada e a
// bateria que estava nela se perde. Mapa sem semente (montado à mão) fica como começou.
function shuffleResources(cave: Cave) {
  const { seed, resets = 0 } = cave.map;
  if (seed === undefined) return;
  const fresh = generateMap(seed, (seed + resets * ROUND_SEED_STEP) >>> 0);
  for (const house of cave.houses) clearYard(fresh, house);
  cave.startCells = fresh.cells;
  Object.assign(cave.map, { miner: fresh.miner, yard: fresh.yard, lamps: fresh.lamps });
  if (cave.miner && fresh.miner) cave.miner = { position: { ...fresh.miner }, battery: null, nextAt: 0, lastTick: cave.miner.lastTick, inside: new Map() };
}

// Põe cada célula como no começo da rodada e apaga as rachaduras. Onde há construção, o buraco fica.
function restoreCells(cave: Cave) {
  cave.startCells.forEach((cell, index) => {
    if (!cave.structures.has(index)) setCell(cave.map, index, cell);
  });
  cave.wallDamage.clear();
}

function sendToBase(cave: Cave, player: CavePlayer) {
  // Nada que esteja em andamento leva o boneco para fora da base.
  player.dashing = undefined;
  player.knockback = undefined;
  player.spinning = undefined;
  player.drawingSince = undefined;
  player.aiming = false;
  player.looting = undefined;
  // O morto renasce já (Infinity: sem esperar o tempo da lápide).
  if (respawnPlayer(cave, player, Infinity)) return;
  player.position = findSpawn(cave, player.team, player.id);
  player.exact = { ...player.position };
  player.floor = 0;
  player.stairsLocked = false;
}
