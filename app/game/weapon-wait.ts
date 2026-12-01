import { heldSlot } from "@/app/game/inventory";
import type { CavePlayer, WeaponWait } from "@/app/types/cave";
import { isReady } from "@/app/types/weapon";
import { cheatOn } from "@/app/game/cheats";
import { isPunch, PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";

// Espera da arma na mão (be23, AC-265): intervalo entre ataques, recarga
// (R da Pistola, flecha do Arco) e soco que acertou um bloco. Vale a que
// ainda tem mais a esperar; sem espera nenhuma, devolve null.
export function weaponWait(player: CavePlayer, now: number): WeaponWait | null {
  const slot = heldSlot(player);
  if (!isReady(slot) || cheatOn(player, "noCooldown")) return null;

  const waits: WeaponWait[] = [];
  const add = (readyAt: number, totalMs: number) => {
    if (readyAt > now) waits.push({ remainingMs: readyAt - now, totalMs });
  };

  add(player.lastPunchAt + slot.weapon.cooldown, slot.weapon.cooldown);
  // be40: aplicando a poção, o anel mostra quanto falta para a cura cair.
  if (player.healing) add(player.healing.endsAt, slot.weapon.potion?.applyMs ?? 0);
  if (slot.weapon.dashCooldown && player.lastDashAt !== undefined) add(player.lastDashAt + slot.weapon.dashCooldown, slot.weapon.dashCooldown);
  const reloadMs = slot.weapon.reloadMs ?? 0;
  add(player.reloadReadyAt, reloadMs);
  if (slot.reloadAt !== undefined) add(slot.reloadAt, reloadMs);
  if (isPunch(slot.weapon) && player.punchBlockAt !== undefined) {
    add(player.punchBlockAt + PUNCH_BLOCK_COOLDOWN_MS, PUNCH_BLOCK_COOLDOWN_MS);
  }

  return waits.reduce<WeaponWait | null>(
    (longest, wait) => (longest === null || wait.remainingMs > longest.remainingMs ? wait : longest),
    null,
  );
}
