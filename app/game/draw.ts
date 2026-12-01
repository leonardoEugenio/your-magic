import { isReady, type DrawLevel, type Weapon } from "@/app/types/weapon";
import type { CavePlayer } from "@/app/types/cave";

// Arco: apertar o clique começa a puxar a corda; soltar atira. Quanto mais tempo
// puxando, mais longe e mais rápido a flecha vai (os níveis de `weapon.draw`). Quem
// mede o tempo é o servidor, do "começou a puxar" até o tiro.

// Os 3 níveis do arco: clique rápido (metade do alcance, velocidade de sempre),
// meio puxado a partir de 350 ms (alcance de sempre, 25% mais rápida) e no máximo
// a partir de 900 ms (50% mais longe e 50% mais rápida). A tela usa os mesmos tempos.
export const BOW_DRAW: DrawLevel[] = [
  { ms: 0, range: 0.5, speed: 1 },
  { ms: 350, range: 1, speed: 1.25 },
  { ms: 900, range: 1.5, speed: 1.5 },
];

function heldDraw(player: CavePlayer): DrawLevel[] | undefined {
  const slot = player.slots[player.selectedSlot];
  return slot && isReady(slot) ? slot.weapon.draw : undefined;
}

// Começa ou para de puxar (parar sem atirar: trocou de arma, saiu da janela).
// Só puxa com arco na mão e vivo. Devolve true se mudou.
export function setDrawing(player: CavePlayer, on: boolean, now: number): boolean {
  const drawing = on && heldDraw(player) !== undefined && player.dead === undefined && !player.carrying;
  if (drawing === (player.drawingSince !== undefined)) return false;
  player.drawingSince = drawing ? now : undefined;
  return true;
}

// Nível do tiro agora e a corda volta ao lugar. Sem ter puxado (Espaço, clique sem
// segurar), vale o primeiro nível.
export function releaseDraw(player: CavePlayer, weapon: Weapon, now: number): DrawLevel | undefined {
  const held = now - (player.drawingSince ?? now);
  player.drawingSince = undefined;
  return weapon.draw?.filter((level) => held >= level.ms).at(-1);
}
