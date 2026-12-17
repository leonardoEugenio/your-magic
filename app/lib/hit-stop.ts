// Pausa do acerto (só aparência): quando o próprio jogador acerta alguém, a tela segura o mesmo
// quadro por um instante, e o golpe ganha peso. O jogo de verdade não para: o servidor e os
// tempos de ataque seguem iguais, só o desenho espera.
export const HIT_STOP_MS = 45;
// Acertos em sequência (o giro do machado bate a cada 200 ms) não empilham pausas.
export const HIT_STOP_GAP_MS = 250;

let until = -Infinity;
let lastAt = -Infinity;

export function startHitStop(now: number = performance.now()): void {
  if (now - lastAt < HIT_STOP_GAP_MS) return;
  lastAt = now;
  until = now + HIT_STOP_MS;
}

export const hitStopped = (now: number): boolean => now < until;
