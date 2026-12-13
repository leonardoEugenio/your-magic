import { AIM_SPEED } from "@/app/game/scope";
import type { PlayerView } from "@/app/types/cave";
import type { Scope } from "@/app/types/weapon";

// A luneta da arma pronta na mão, pelo que a view diz (a regra é do servidor: app/game/scope.ts).
export function heldScopeOf(view: PlayerView): Scope | undefined {
  const slot = view.slotDetails[view.selectedSlot];
  return slot?.status === "pronta" ? slot.scope : undefined;
}

// Até onde o tiro da arma na mão chega (para o laser da sniper), em células. O
// servidor solta o tiro 1 célula à frente e conta essa célula no alcance, então
// a bala anda 1 célula a menos que o alcance da arma (app/game/projectile.ts).
export function heldRangeOf(view: PlayerView): number {
  return Math.max(0, (view.slotDetails[view.selectedSlot]?.range ?? 0) - 1);
}

// Quanto da velocidade normal o passo previsto anda: 1/3 mirando com luneta na mão
// ou puxando a corda do arco (o servidor faz a mesma conta em app/game/cave.ts).
export function aimSpeed(view: PlayerView, scoping: boolean, drawing = false): number {
  const bow = view.slotDetails[view.selectedSlot]?.draw === true;
  return (scoping && heldScopeOf(view)) || (drawing && bow) ? AIM_SPEED : 1;
}

// be49: a dispersão da arma pronta na mão (graus para cada lado), se ela espalha.
export function heldInaccuracyOf(view: PlayerView): number | undefined {
  const slot = view.slotDetails[view.selectedSlot];
  return slot?.status === "pronta" ? slot.inaccuracy : undefined;
}

// A abertura mirando, na arma que a tem (shotgun).
export function heldAimedInaccuracyOf(view: PlayerView): number | undefined {
  const slot = view.slotDetails[view.selectedSlot];
  return slot?.status === "pronta" ? slot.aimedInaccuracy : undefined;
}
