import { BODY_HALF } from "@/app/game/body";
import { damagePlayer, playerDamageOf } from "@/app/game/health";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

// Giro do machado (botão direito): o boneco rodopia por `spin.ms` (3 s) e, a cada
// `spin.everyMs` (100 ms), quem estiver a até `spin.range` (2 blocos) leva `spin.damage`
// (15). Dá para andar girando — e mais rápido (SPIN_SPEED); golpear, não. Começa na hora e fere já no começo.

// be46: girando, o boneco anda 1,5 vez mais rápido.
export const SPIN_SPEED = 1.5;

// O giro ainda está na espera (contada do começo do anterior)?
export function spinResting(player: CavePlayer, weapon: Weapon, now: number): boolean {
  return now - (player.lastSpinAt ?? -Infinity) < (weapon.spin?.cooldown ?? 0);
}

// Começa a girar. Devolve false se já está girando ou na espera.
export function startSpin(cave: Cave, player: CavePlayer, weapon: Weapon, now: number): boolean {
  if (!weapon.spin || player.spinning || spinResting(player, weapon, now)) return false;
  player.lastSpinAt = now;
  player.spinning = { until: now + weapon.spin.ms, nextHitAt: now, weapon };
  stepSpins(cave, now);
  return true;
}

// Inimigos vivos, no mesmo andar, com o centro a até `range` (mais o corpo) do centro de quem gira.
function enemiesAround(cave: Cave, player: CavePlayer, range: number): CavePlayer[] {
  return [...cave.players.values()].filter(
    (other) =>
      !other.dead &&
      other.team !== player.team &&
      other.floor === player.floor &&
      Math.hypot(other.exact.x - player.exact.x, other.exact.y - player.exact.y) <= range + BODY_HALF,
  );
}

// Avança os giros até `now`: fere na hora certa e termina os que acabaram (ou cuja
// arma saiu da mão, ou cujo dono morreu). Devolve true se algo mudou.
export function stepSpins(cave: Cave, now: number): boolean {
  let changed = false;
  for (const player of cave.players.values()) {
    const spinning = player.spinning;
    if (!spinning) continue;
    const spin = spinning.weapon.spin;
    const inHand = player.slots[player.selectedSlot]?.weapon === spinning.weapon;
    while (spin && inHand && !player.dead && spinning.nextHitAt <= now && spinning.nextHitAt < spinning.until) {
      for (const enemy of enemiesAround(cave, player, spin.range)) {
        damagePlayer(cave, player, enemy, spin.damage ?? playerDamageOf(spinning.weapon), { how: "weapon", weapon: spinning.weapon.name });
      }
      spinning.nextHitAt += spin.everyMs;
      changed = true;
    }
    if (!spin || !inHand || player.dead || now >= spinning.until) {
      player.spinning = undefined;
      changed = true;
    }
  }
  return changed;
}
