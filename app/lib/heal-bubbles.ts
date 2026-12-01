// be40: bolhas verdes de cura em volta do boneco (folha efeitos/bolhas-cura, 8 quadros).
// Tocam por HEAL_BUBBLES_MS a cada cura, a 12 quadros por segundo, em loop.
export const HEAL_BUBBLES_MS = 1000;
const FRAME_MS = 1000 / 12;
const FRAME_COUNT = 8;

// Quadro das bolhas `sinceMs` depois da cura; null quando elas já acabaram (ou antes de começar).
export function healBubbleFrame(sinceMs: number): string | null {
  if (sinceMs < 0 || sinceMs >= HEAL_BUBBLES_MS) return null;
  return `bolhas-cura-${Math.floor(sinceMs / FRAME_MS) % FRAME_COUNT}`;
}
