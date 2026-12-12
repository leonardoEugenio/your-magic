import { isBreakable } from "@/app/game/blocks";
import { setCell } from "@/app/game/grid";
import { respawnPlayer } from "@/app/game/health";
import { findSpawn } from "@/app/game/spawn";
import type { Cave, CavePlayer } from "@/app/types/cave";

// be57: depois de um ponto que não encerra a partida, a rodada recomeça: o que foi minerado volta, as
// construções ficam e todos vão para a própria base. Lógica pura.

export function resetRound(cave: Cave): void {
  restoreMinedBlocks(cave);
  cave.projectiles = [];
  for (const player of cave.players.values()) {
    // be47: o espantalho de teste não sai do lugar.
    if (!player.dummy) sendToBase(cave, player);
  }
}

// Volta cada bloco quebrável do começo da partida e apaga as rachaduras. Onde há construção, o buraco fica.
function restoreMinedBlocks(cave: Cave) {
  cave.startCells.forEach((cell, index) => {
    if (isBreakable(cell) && !cave.structures.has(index)) setCell(cave.map, index, cell);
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
