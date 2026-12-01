import { isReady } from "@/app/types/weapon";
import type { CavePlayer } from "@/app/types/cave";
import type { Scope } from "@/app/types/weapon";

// Mira com o botão direito (luneta da sniper, pistola e binóculo): enquanto
// mira, o boneco anda a 1/3 da velocidade, a tela se afasta e quem mira vê
// mais longe (só o que já enxergaria: a sombra continua valendo).
export const AIM_SPEED = 1 / 3;

// A mira da arma pronta na mão, se ela tiver.
export function heldScope(player: CavePlayer): Scope | undefined {
  const slot = player.slots[player.selectedSlot];
  return slot && isReady(slot) ? slot.weapon.scope : undefined;
}

// Liga ou desliga a mira. Só liga com arma de mira na mão e vivo. Devolve true se mudou.
export function setAiming(player: CavePlayer, on: boolean): boolean {
  const aiming = on && heldScope(player) !== undefined && player.dead === undefined && !player.carrying;
  const changed = (player.aiming ?? false) !== aiming;
  player.aiming = aiming;
  return changed;
}

// A mira em uso agora (mirando e com a arma ainda na mão).
export function aimingScope(player: CavePlayer): Scope | undefined {
  return player.aiming && player.dead === undefined ? heldScope(player) : undefined;
}
