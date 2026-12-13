import type { Projectile } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

// Shotgun: um disparo solta `count` chumbos num leque de `spread` graus em volta da
// mira (`aimedSpread` mirando). O dano de TODOS os chumbos juntos cai com a distância percorrida: colado
// vale `near` (metade da vida) ou, mirando, `aimedNear` (70%); no fim do alcance, `far`.
// Cada chumbo leva uma parte igual: quanto mais perto, mais chumbos acertam e
// mais forte cada um bate.

// Ângulos dos tiros de um disparo (arma sem chumbos: só a mira).
export function pelletAngles(weapon: Weapon, aim: number, aimed = false): number[] {
  const pellets = weapon.pellets;
  if (!pellets || pellets.count <= 1) return [aim];
  const spread = aimed ? pellets.aimedSpread : pellets.spread;
  return Array.from({ length: pellets.count }, (_, index) => aim - spread / 2 + (spread * index) / (pellets.count - 1));
}

// Dano de um chumbo pela distância até a boca da arma; arma sem chumbos: `base`.
export function pelletDamage(projectile: Projectile, base: number): number {
  const pellets = projectile.weapon.pellets;
  if (!pellets || !projectile.start) return base;
  const travelled = Math.hypot(projectile.position.x - projectile.start.x, projectile.position.y - projectile.start.y);
  const t = Math.min(1, travelled / Math.max(1, projectile.weapon.max_range));
  const near = projectile.aimed ? pellets.aimedNear : pellets.near;
  return (near + (pellets.far - near) * t) / pellets.count;
}
