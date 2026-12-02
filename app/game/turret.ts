import { hasLineOfSight } from "@/app/game/line-of-sight";
import { fireFromTurret, projectileReach } from "@/app/game/projectile";
import { SHOP_ITEMS } from "@/app/game/shop-catalog";
import { emitSound } from "@/app/game/sound";
import { TURRETS } from "@/app/game/turret-catalog";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { mediaAmmoOf, takeMediaAmmo } from "@/app/game/warehouse";
import type { Structure } from "@/app/types/structure";
import type { TurretReloadView, TurretState, TurretStats } from "@/app/types/turret";
import type { Weapon } from "@/app/types/weapon";

// Torretas (be39): contas puras do alvo, do giro, da rajada e do sorteio de cada tiro, e a
// recarga com F. O servidor decide tudo; o sorteio é injetável para os testes.

// Até onde o jogador alcança a torreta para recarregar, do centro dela (ASM-275).
export const TURRET_RELOAD_REACH = 1.5;

// Margem a mais, em células, para o tiro "errado" passar mesmo ao lado do alvo.
const MISS_MARGIN = 0.05;

// A bala da torreta é a da pistola (velocidade e largura), com o dano e o alcance dela.
export function turretBullet(stats: TurretStats): Weapon {
  const pistol = SHOP_ITEMS.find((item) => item.id === "pistola");
  if (!pistol) throw new Error("A loja não tem a pistola");
  return { ...pistol.weapon, name: "Torreta", scope: undefined, playerDamage: stats.damage, max_range: stats.range };
}

const toDegrees = (radians: number) => (radians * 180) / Math.PI;

// Leva o ângulo para o intervalo de -180 a 180 graus.
export function normalizeAngle(angle: number): number {
  const wrapped = (((angle + 180) % 360) + 360) % 360;
  return wrapped - 180;
}

// Quanto falta (com sinal, o caminho mais curto) para girar de `from` até `to`.
export const angleDifference = (from: number, to: number): number => normalizeAngle(to - from);

// Gira `current` em direção a `desired` até `maxTurn` graus.
export function turnToward(current: number, desired: number, maxTurn: number): number {
  const difference = angleDifference(current, desired);
  return normalizeAngle(current + Math.max(-maxTurn, Math.min(maxTurn, difference)));
}

// O alvo da torreta em `center`, do time `team`: o inimigo vivo mais perto, no chão, a até
// `range` células do centro e com linha de visão livre (parede, rocha ou construção tapam).
export function chooseTarget(cave: Cave, center: Position, team: Team, stats: TurretStats): CavePlayer | undefined {
  let target: CavePlayer | undefined;
  let nearest = Infinity;
  for (const player of cave.players.values()) {
    // be47: o espantalho de teste não é alvo (não gasta a munição da torreta).
    if (player.dead || player.dummy || player.team === team || player.floor !== 0) continue;
    const distance = Math.hypot(player.exact.x - center.x, player.exact.y - center.y);
    if (distance > stats.range || distance >= nearest) continue;
    if (!hasLineOfSight(cave, center, player.position)) continue;
    target = player;
    nearest = distance;
  }
  return target;
}

// Para onde sai a bala (ASM-272): com a taxa de acerto, na direção do alvo com desvio de até
// metade da dispersão; no resto, desviada para fora do corpo dele (passa ao lado). Cada
// `random()` devolve um número de 0 a 1 (o sorteio é do servidor).
export function shotAngle(stats: TurretStats, toTarget: number, distance: number, reach: number, random: () => number): number {
  if (random() < stats.hitRate) return toTarget + (random() * 2 - 1) * (stats.spread / 2);
  // O menor desvio com que a bala passa a mais de `reach` (largura e corpo) do centro do alvo.
  const closest = Math.asin(Math.min(1, (reach + MISS_MARGIN) / Math.max(distance, reach + MISS_MARGIN)));
  const offset = toDegrees(closest) + random() * stats.spread;
  return toTarget + (random() < 0.5 ? -offset : offset);
}

// Um tique da torreta `structure` (na célula `at`): escolhe o alvo, gira o cano e atira em
// rajadas. Devolve true se algo que a tela vê mudou (cano, munição, tiro).
function stepTurret(cave: Cave, structure: Structure, turret: TurretState, at: Position, now: number, random: () => number): boolean {
  const stats = TURRETS[turret.kind];
  const passed = turret.lastStepAt === undefined ? 0 : now - turret.lastStepAt;
  turret.lastStepAt = now;
  const target = chooseTarget(cave, at, structure.team, stats);

  // Trocar de alvo (ou perdê-lo) recomeça a aquisição e, no meio da rajada, encerra a rajada e começa a espera.
  if (target?.id !== turret.targetId) {
    turret.targetId = target?.id;
    turret.acquiredAt = target ? now : undefined;
    if (turret.burstLeft > 0) {
      turret.burstLeft = 0;
      turret.nextBurstAt = now + stats.waitMs;
    }
  }
  if (!target || turret.acquiredAt === undefined) return false;

  const toTarget = toDegrees(Math.atan2(target.exact.y - at.y, target.exact.x - at.x));
  const before = turret.angle;
  turret.angle = turnToward(turret.angle, toTarget, (stats.rotationSpeed * passed) / 1000);
  const turned = turret.angle !== before;

  if (turret.ammo <= 0) {
    turret.burstLeft = 0;
    return turned;
  }
  if (now - turret.acquiredAt < stats.acquireMs) return turned;
  // A rajada só começa com o cano apontado para o alvo (ASM-274); depois dela, só o ritmo conta.
  const inBurst = turret.burstLeft > 0;
  const aimed = Math.abs(angleDifference(turret.angle, toTarget)) <= stats.spread / 2;
  const ready = inBurst ? now >= turret.nextShotAt : now >= turret.nextBurstAt && aimed;
  if (!ready) return turned;

  const bullet = turretBullet(stats);
  const distance = Math.hypot(target.exact.x - at.x, target.exact.y - at.y);
  const angle = shotAngle(stats, toTarget, distance, projectileReach(bullet), random);
  fireFromTurret(cave, { ownerId: structure.ownerId, team: structure.team, at }, bullet, angle, now);
  emitSound(cave, "tiro-metralhadora", at);
  turret.ammo -= 1;
  turret.burstLeft = inBurst ? turret.burstLeft - 1 : stats.burst - 1;
  if (turret.burstLeft > 0) turret.nextShotAt = now + stats.cadenceMs;
  else turret.nextBurstAt = now + stats.waitMs;
  return true;
}

// Anda todas as torretas do mapa. Devolve true se alguma mudou algo visível.
export function stepTurrets(cave: Cave, now: number, random: () => number = Math.random): boolean {
  if (cave.winner) return false;
  let changed = false;
  for (const [index, structure] of cave.structures) {
    if (!structure.turret) continue;
    const at = { x: index % cave.map.width, y: Math.floor(index / cave.map.width) };
    if (stepTurret(cave, structure, structure.turret, at, now, random)) changed = true;
  }
  return changed;
}

// A torreta do time de `player` mais perto dele, a até TURRET_RELOAD_REACH do centro (ou nada).
function nearestOwnTurret(cave: Cave, player: CavePlayer): { turret: TurretState; at: Position } | undefined {
  if (player.dead || player.floor !== 0) return undefined;
  let found: { turret: TurretState; at: Position } | undefined;
  let nearest = Infinity;
  for (const [index, structure] of cave.structures) {
    if (!structure.turret || structure.team !== player.team) continue;
    const at = { x: index % cave.map.width, y: Math.floor(index / cave.map.width) };
    const distance = Math.hypot(at.x - player.exact.x, at.y - player.exact.y);
    if (distance <= TURRET_RELOAD_REACH && distance < nearest) {
      found = { turret: structure.turret, at };
      nearest = distance;
    }
  }
  return found;
}

// "reloaded": ganhou tiros (a munição saiu do armazém) · "full": já está cheia · "no-ammo": o armazém do
// time não tem munição média · "far": não há torreta do time por perto (F detona o C4).
export type TurretReloadResult = "reloaded" | "full" | "no-ammo" | "far";

// Quantas balas entram agora: o que cabe, até `reload.amount`, e só o que o armazém tem de munição média.
function reloadAmount(cave: Cave, team: Team, turret: TurretState): number {
  const stats = TURRETS[turret.kind];
  return Math.max(0, Math.min(stats.maxAmmo - turret.ammo, stats.reload.amount, mediaAmmoOf(cave, team)));
}

// Tecla F perto da própria torreta (ASM-275): põe até `amount` tiros nela, tirados da munição média
// do armazém do time. Com menos munição no armazém do que `amount`, ela recebe só o que há.
export function reloadTurret(cave: Cave, playerId: string): TurretReloadResult {
  const player = cave.players.get(playerId);
  const near = player && nearestOwnTurret(cave, player);
  if (!player || !near) return "far";
  const { turret, at } = near;
  if (turret.ammo >= TURRETS[turret.kind].maxAmmo) return "full";
  const loaded = reloadAmount(cave, player.team, turret);
  if (loaded <= 0) return "no-ammo";
  takeMediaAmmo(cave, player.team, loaded);
  turret.ammo += loaded;
  emitSound(cave, "recarga-torreta", at);
  return "reloaded";
}

// O convite de recarga que a view leva: só perto de uma torreta do próprio time (vivo, no chão).
export function turretReloadView(cave: Cave, player: CavePlayer): TurretReloadView | undefined {
  const near = nearestOwnTurret(cave, player);
  if (!near) return undefined;
  const amount = reloadAmount(cave, player.team, near.turret);
  return { amount, stock: mediaAmmoOf(cave, player.team), affordable: amount > 0, at: near.at };
}
