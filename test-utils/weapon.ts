import { STARTING_PUNCH } from "@/app/types/cave";
import { isRanged, type Weapon } from "@/app/types/weapon";

// Arma de teste: parte do soco e muda só o que o teste pede (preço 1 se não disser outro).
// Arma de distância tem pelo menos 1 tiro por carga e recarga de pelo menos 1 ponto.
export function testWeapon(changes: Record<string, unknown> = {}): Weapon {
  const weapon = { ...STARTING_PUNCH, price: 1, ...changes } as Weapon;
  if (!isRanged(weapon)) return weapon;
  return { ...weapon, ammo_capacity: Math.max(1, weapon.ammo_capacity), ammo_cost: Math.max(1, weapon.ammo_cost) };
}
