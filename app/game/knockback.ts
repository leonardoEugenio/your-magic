import { resistedPushCells, wornArmor } from "@/app/game/armor";
import { canStepTo, slide } from "@/app/game/slide";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";

// Empurrão da explosão (be30): em vez de pular as células de uma vez, o boneco
// anda uma célula a cada KNOCKBACK_STEP_MS, como no dash. Não tem animação e,
// enquanto dura, o jogador não anda nem ataca (cave.ts confere `knockback`).

// Mesmo ritmo do dash padrão: 2 células em 120 ms (ASM-211).
export const KNOCKBACK_STEP_MS = 60;

let nextOrder = 1;

// Começa o empurrão de `cells` células na direção `step`, menos a resistência a
// empurrão da armadura (be37). Corta o dash em andamento: quem leva a explosão no
// meio do dash é jogado para longe.
export function startKnockback(player: CavePlayer, step: Position, cells: number, now: number): void {
  cells = resistedPushCells(cells, wornArmor(player));
  if (cells <= 0) return;
  player.dashing = undefined;
  player.knockback = { step, cellsLeft: cells, stepMs: KNOCKBACK_STEP_MS, nextStepAt: now + KNOCKBACK_STEP_MS, order: nextOrder++ };
}

// Avança os empurrões até `now`, na ordem em que começaram. Devolve true se
// algum boneco mudou.
export function stepKnockbacks(cave: Cave, now: number): boolean {
  const pushed = [...cave.players.values()].filter((player) => player.knockback);
  pushed.sort((a, b) => a.knockback!.order - b.knockback!.order);
  for (const player of pushed) {
    const push = player.knockback!;
    while (player.knockback === push && now >= push.nextStepAt) {
      push.nextStepAt += push.stepMs;
      advance(cave, player);
    }
  }
  return pushed.length > 0;
}

// Um passo do empurrão. Parede, rocha, bandeira ou jogador na frente acabam
// com ele (as mesmas regras de parada do dash).
function advance(cave: Cave, player: CavePlayer): void {
  const push = player.knockback!;
  if (player.dead || !canStepTo(cave, player.position, push.step)) {
    player.knockback = undefined;
    return;
  }
  slide(cave, player, push.step, 1);
  push.cellsLeft -= 1;
  if (push.cellsLeft <= 0) player.knockback = undefined;
}
