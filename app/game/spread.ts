import { aimingScope } from "@/app/game/scope";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

// be48: Pistola e Sniper só são precisas mirando (botão direito) e paradas. Sem mirar
// ou andando, a bala sai num ângulo sorteado até `weapon.inaccuracy` graus para cada
// lado da mira. As outras armas não têm `inaccuracy` e saem sempre na mira.

// Moveu-se há menos que isso: conta como andando.
export const MOVING_MS = 150;

export const isMoving = (player: CavePlayer, now: number): boolean => now - player.lastMoveAt < MOVING_MS;

// O ângulo em que a bala sai, em graus.
export function shotAngle(cave: Cave, player: CavePlayer, weapon: Weapon, aim: number, now: number): number {
  const limit = weapon.inaccuracy ?? 0;
  const steady = aimingScope(player) !== undefined && !isMoving(player, now);
  if (limit === 0 || steady) return aim;
  const random = cave.random ?? Math.random;
  return aim + (random() * 2 - 1) * limit;
}
