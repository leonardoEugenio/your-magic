import { breakArea } from "@/app/game/area";
import { cellAt, stepFrom } from "@/app/game/grid";
import type { Cave, CavePlayer, Projectile } from "@/app/types/cave";
import { isRanged, isReady } from "@/app/types/weapon";

// Velocidade do projétil em células por segundo (ASM-050).
export const PROJECTILE_MIN_SPEED = 4;
export const PROJECTILE_MAX_SPEED = 30;

export type FireResult = "shot" | "no-ammo";
export type ReloadResult = "reloaded" | "full" | "no-matter" | "not-ranged";

let nextProjectileId = 1;

function stepMsFor(speed: number): number {
  const cellsPerSecond = Math.min(PROJECTILE_MAX_SPEED, Math.max(PROJECTILE_MIN_SPEED, speed));
  return Math.round(1000 / cellsPerSecond);
}

// Avança o projétil uma célula. Parede quebra (com a área da arma) e o para.
// Rocha, bandeira, borda ou o fim do alcance também o param, e aí só a
// explosão (se houver) quebra paredes em volta. Devolve false quando ele some.
function advance(cave: Cave, projectile: Projectile): boolean {
  const next = stepFrom(projectile.position, projectile.direction);
  const owner = cave.players.get(projectile.ownerId);
  const cell = cellAt(cave.map, next.x, next.y);
  projectile.remaining -= 1;

  if (cell === "#") {
    breakArea(cave, owner, next, projectile.direction, projectile.weapon, true);
    return false;
  }
  if (cell !== ".") {
    breakArea(cave, owner, projectile.position, projectile.direction, projectile.weapon, false);
    return false;
  }
  projectile.position = next;
  if (projectile.remaining > 0) return true;
  breakArea(cave, owner, next, projectile.direction, projectile.weapon, false);
  return false;
}

// Dispara a arma de distância selecionada: gasta 1 tiro e solta o projétil,
// que já aparece na célula à frente do boneco. Quem chama confere o intervalo.
export function fire(cave: Cave, player: CavePlayer, now: number): FireResult {
  const slot = player.slots[player.selectedSlot];
  if (!slot || slot.ammo <= 0) return "no-ammo";
  slot.ammo -= 1;

  const stepMs = stepMsFor(slot.weapon.projectile_speed);
  const projectile: Projectile = {
    id: nextProjectileId++,
    ownerId: player.id,
    position: { ...player.position },
    direction: player.facing,
    remaining: slot.weapon.max_range,
    stepMs,
    nextStepAt: now + stepMs,
    weaponType: slot.weapon.weapon_type,
    weapon: slot.weapon,
  };
  if (advance(cave, projectile)) cave.projectiles.push(projectile);
  return "shot";
}

// Avança todos os projéteis até `now`. Devolve true se algum mudou.
export function stepProjectiles(cave: Cave, now: number): boolean {
  let changed = false;
  cave.projectiles = cave.projectiles.filter((projectile) => {
    let alive = true;
    while (alive && now >= projectile.nextStepAt) {
      alive = advance(cave, projectile);
      projectile.nextStepAt += projectile.stepMs;
      changed = true;
    }
    return alive;
  });
  return changed;
}

// Tecla R: paga `ammo_cost` pontos de matéria e enche a carga da arma de
// distância selecionada. Carga cheia não cobra.
export function reload(cave: Cave, id: string): ReloadResult {
  const player = cave.players.get(id);
  const slot = player?.slots[player.selectedSlot];
  if (!player || !slot || !isReady(slot) || !isRanged(slot.weapon)) return "not-ranged";
  if (slot.ammo >= slot.weapon.ammo_capacity) return "full";
  if (player.points < slot.weapon.ammo_cost) return "no-matter";

  player.points -= slot.weapon.ammo_cost;
  slot.ammo = slot.weapon.ammo_capacity;
  return "reloaded";
}
