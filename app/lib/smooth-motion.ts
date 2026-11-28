import { CELLS_PER_SECOND } from "@/app/game/body";

// Movimento liso (só aparência): o que aparece na tela anda em VELOCIDADE
// CONSTANTE até a última posição que o servidor mandou, a cada quadro. Não
// depende da hora em que a view chegou, então views irregulares pela rede não
// viram pulos. As regras (quando o passo acontece) continuam no servidor.

// Velocidade do boneco no servidor (app/game/body.ts): 5 células por segundo.
export const CELLS_PER_MS = CELLS_PER_SECOND / 1000;
// Mais de 1 célula atrás: anda mais rápido até alcançar.
const CATCH_UP_FACTOR = 2;
// Alvo longe demais (reapareceu, trocou de time, entrou na visão): pula direto.
export const JUMP_CELLS = 1.5;
// Quadro muito longo (aba voltando do fundo) não vira um salto enorme.
export const MAX_FRAME_MS = 50;

export type Mover = { x: number; y: number; targetX: number; targetY: number };

export function createMover(x: number, y: number): Mover {
  return { x, y, targetX: x, targetY: y };
}

export function setTarget(mover: Mover, x: number, y: number): void {
  mover.targetX = x;
  mover.targetY = y;
  if (Math.hypot(x - mover.x, y - mover.y) > JUMP_CELLS) {
    mover.x = x;
    mover.y = y;
  }
}

// Avança `elapsedMs` em direção ao alvo, sem passar dele nem voltar.
export function advance(mover: Mover, elapsedMs: number): void {
  const dx = mover.targetX - mover.x;
  const dy = mover.targetY - mover.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0 || elapsedMs <= 0) return;
  const speed = distance > 1 ? CELLS_PER_MS * CATCH_UP_FACTOR : CELLS_PER_MS;
  const step = speed * Math.min(elapsedMs, MAX_FRAME_MS);
  if (step >= distance) {
    mover.x = mover.targetX;
    mover.y = mover.targetY;
    return;
  }
  mover.x += (dx / distance) * step;
  mover.y += (dy / distance) * step;
}
