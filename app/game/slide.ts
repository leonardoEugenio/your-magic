import { terrainAt } from "@/app/game/structures";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";

// Deslizar o boneco célula a célula (be17): o dash da Espada e o empurrão do
// C4 usam as mesmas regras de parada.

// Uma das 8 direções (retas e diagonais, a cada 45°) mais próxima de `angle`.
export function snapStep(angle: number): Position {
  const snapped = (Math.round(angle / 45) * 45 * Math.PI) / 180;
  return { x: Math.round(Math.cos(snapped)), y: Math.round(Math.sin(snapped)) };
}

function someoneAt(cave: Cave, position: Position): boolean {
  for (const other of cave.players.values()) {
    if (other.position.x === position.x && other.position.y === position.y) return true;
  }
  return false;
}

const isPath = (cave: Cave, x: number, y: number) => terrainAt(cave, x, y) === ".";

// Pode dar um passo de `from` para `from + step`: a célula de destino é
// caminho sem ninguém e, na diagonal, não passa espremido entre duas paredes.
// `throughPlayers`: o dash atravessa jogadores em vez de parar neles.
export function canStepTo(cave: Cave, from: Position, step: Position, throughPlayers = false): boolean {
  const next = { x: from.x + step.x, y: from.y + step.y };
  if (!isPath(cave, next.x, next.y) || (!throughPlayers && someoneAt(cave, next))) return false;
  const diagonal = step.x !== 0 && step.y !== 0;
  return !diagonal || isPath(cave, from.x + step.x, from.y) || isPath(cave, from.x, from.y + step.y);
}

// Anda até `cells` células na direção `step`, parando antes de parede, rocha,
// bandeira ou jogador (menos com `throughPlayers`, o dash). Termina no centro da célula (movimento livre).
// Devolve quantas células andou.
export function slide(cave: Cave, player: CavePlayer, step: Position, cells: number, throughPlayers = false): number {
  // be47: o espantalho de teste fica preso no chão (dash e explosão não o empurram).
  if (player.dummy) return 0;
  let moved = 0;
  while (moved < cells && canStepTo(cave, player.position, step, throughPlayers)) {
    player.position = { x: player.position.x + step.x, y: player.position.y + step.y };
    moved += 1;
  }
  player.exact = { ...player.position };
  return moved;
}
