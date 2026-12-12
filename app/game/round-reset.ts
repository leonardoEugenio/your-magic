import { isBreakable } from "@/app/game/blocks";
import { setCell } from "@/app/game/grid";
import { respawnPlayer } from "@/app/game/health";
import { refreshMemories } from "@/app/game/player-memory";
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
  const restored: number[] = [];
  cave.startCells.forEach((cell, index) => {
    if (!isBreakable(cell) || cave.structures.has(index)) return;
    setCell(cave.map, index, cell);
    restored.push(index);
  });
  cave.wallDamage.clear();
  // be58: a penumbra de quem já viu esses blocos também volta.
  refreshMemories(cave, restored);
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
