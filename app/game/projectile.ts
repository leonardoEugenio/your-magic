import { isOpenGround } from "@/app/game/blocks";
import { cheatOn } from "@/app/game/cheats";
import { cornerWall } from "@/app/game/corner";
import { pelletAngles, pelletDamage } from "@/app/game/pellets";
import { aimingScope } from "@/app/game/scope";
import { shotAngle } from "@/app/game/spread";
import { startKnockback } from "@/app/game/knockback";
import { snapStep } from "@/app/game/slide";
import { terrainAt } from "@/app/game/structures";
import { directionForAngle } from "@/app/game/grid";
import { damagePlayer, playerDamageOf } from "@/app/game/health";
import { houseAt, roomOf } from "@/app/game/house";
import { emitSound } from "@/app/game/sound";
import type { Cave, CavePlayer, Position, Projectile } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { isRanged, isReady, type Weapon, type WeaponSlot } from "@/app/types/weapon";
import { countStat } from "@/app/game/roster";

// Velocidade do projétil em células por segundo (ASM-050; be22: no máximo 16).
export const PROJECTILE_MIN_SPEED = 4;
export const PROJECTILE_MAX_SPEED = 16;
// A sniper (laser longo na luneta) passa desse limite: a bala dela é o dobro da pistola.
export const SNIPER_MAX_SPEED = 28;

// Largura do projétil em células (be22): decide quem ele pega ao passar ao lado.
export const PROJECTILE_DEFAULT_WIDTH = 0.35;
export const PROJECTILE_MIN_WIDTH = 0.2;
export const PROJECTILE_MAX_WIDTH = 1;

export function projectileWidthOf(weapon: Weapon): number {
  const width = weapon.projectileWidth ?? PROJECTILE_DEFAULT_WIDTH;
  return Math.min(PROJECTILE_MAX_WIDTH, Math.max(PROJECTILE_MIN_WIDTH, width));
}

export type FireResult = "shot" | "no-ammo";
// "no-ammo": a arma gasta munição (leve, média ou pesada) e o jogador não tem nenhuma dela.
export type ReloadResult = "reloaded" | "full" | "no-matter" | "no-industrial" | "no-ammo" | "not-ranged";

let nextProjectileId = 1;

// Do chão se acerta quem está na torre de vigia com metade do dano (ele está acima).
export const ROOF_TARGET_DAMAGE_FACTOR = 0.5;

// Em que andar o jogador está para efeito de tiro: no chão, sobre o telhado da casa
// ou sobre uma torre de vigia.
type Level = "ground" | "roof" | "tower";
function levelOf(cave: Cave, player: CavePlayer): Level {
  if (player.floor === 0) return "ground";
  return houseAt(cave, player.position.x, player.position.y) ? "roof" : "tower";
}

// Este tiro pode acertar este inimigo? No mesmo andar, sim. O telhado da casa não
// atira no chão nem leva tiro de lá (e vice-versa): só vale entre quem está nele. Da torre
// se acerta o chão (menos quem está dentro de um cômodo, sob o telhado) e do chão se
// acerta quem está na torre.
function canHit(cave: Cave, owner: CavePlayer | undefined, target: CavePlayer): boolean {
  // Torreta (be39): atira do chão, e o dono dela pode nem estar na partida.
  const from = owner ? levelOf(cave, owner) : "ground";
  const to = levelOf(cave, target);
  if (from === to) return true;
  if (from === "roof" || to === "roof") return false;
  return from === "tower" ? roomOf(cave, target) === undefined : true;
}

// Quem atirou: o jogador dono e o time dele. O tiro de torreta (be39) vale pelo time dela,
// com o dono ou sem ele (`owner` fica vazio).
function shooterOf(cave: Cave, projectile: Projectile): { owner?: CavePlayer; team?: Team } {
  if (projectile.team) return { team: projectile.team };
  const owner = cave.players.get(projectile.ownerId);
  return { owner, team: owner?.team };
}

// O quanto do centro de um jogador o tiro precisa chegar para acertá-lo.
export const projectileReach = (weapon: Weapon): number => projectileWidthOf(weapon) / 2 + 0.5;

// Inimigo mais perto de `point` cujo centro (posição real) está a no máximo
// `largura / 2 + 0,5` célula dele (be22, AC-244). Aliado e o próprio dono, não.
// `floor` limita a um andar (0 chão, 1 telhado); sem ele, vale qualquer um que o tiro alcance.
function enemyNear(cave: Cave, projectile: Projectile, shooter: { owner?: CavePlayer; team: Team }, point: { x: number; y: number }, floor?: 0 | 1): CavePlayer | undefined {
  const reach = projectileReach(projectile.weapon);
  const { owner, team } = shooter;
  let nearest: CavePlayer | undefined;
  let nearestDistance = Infinity;
  for (const player of cave.players.values()) {
    if (player.dead || player.team === team) continue;
    if (floor !== undefined && player.floor !== floor) continue;
    if (!canHit(cave, owner, player)) continue;
    const distance = Math.hypot(player.exact.x - point.x, player.exact.y - point.y);
    if (distance <= reach && distance < nearestDistance) {
      nearest = player;
      nearestDistance = distance;
    }
  }
  return nearest;
}

// Dano do tiro em `target`: pela metade quando vem do chão e acerta o telhado.
function shotDamage(projectile: Projectile, target: CavePlayer): number {
  const base = pelletDamage(projectile, playerDamageOf(projectile.weapon));
  return target.floor === 1 && !projectile.fromRoof ? base * ROOF_TARGET_DAMAGE_FACTOR : base;
}

function hitWith(cave: Cave, projectile: Projectile, owner: CavePlayer | undefined, enemy: CavePlayer): void {
  const cause = { how: "weapon", weapon: projectile.weapon.name } as const;
  if (projectile.team) {
    // Torreta (be39): não há atacante (não conta acerto para o dono); se o dono ainda
    // é do time dela, ele aparece como quem matou (ASM-278).
    const result = damagePlayer(cave, undefined, enemy, shotDamage(projectile, enemy), cause, "projetil");
    const turretOwner = cave.players.get(projectile.ownerId);
    if (result === "died" && enemy.dead && turretOwner?.team === projectile.team) {
      enemy.dead.killer = turretOwner.username;
      // be44: o abate da torreta conta para o dono (ASM-314).
      countStat(turretOwner, "kills");
    }
    return;
  }
  const result = damagePlayer(cave, owner, enemy, shotDamage(projectile, enemy), cause, "projetil");
  if (result !== "died") pushBack(projectile, enemy);
  arrowHit(cave, projectile, enemy.exact);
}

// Shotgun: empurra o inimigo na direção do chumbo, uma vez só por disparo.
function pushBack(projectile: Projectile, enemy: CavePlayer): void {
  const cells = projectile.weapon.pellets?.push;
  if (!cells || projectile.pushed?.has(enemy.id)) return;
  projectile.pushed?.add(enemy.id);
  // O relógio do tiro: o passo em que o chumbo chegou.
  startKnockback(enemy, snapStep(projectile.angle), cells, projectile.nextStepAt);
}

// O Arco solta flecha (o resto, tiro): o mesmo critério da tela para o desenho (ASM-194).
const isArrow = (projectile: Projectile): boolean => projectile.weapon.name === "Arco";

// A flecha bateu em algo (parede, rocha, borda ou jogador): som de madeira (ASM-195).
function arrowHit(cave: Cave, projectile: Projectile, at: { x: number; y: number }): void {
  if (isArrow(projectile)) emitSound(cave, "flecha-acerta", at);
}

function stepMsFor(weapon: Weapon): number {
  const limit = weapon.scope?.laser === "longo" ? SNIPER_MAX_SPEED : PROJECTILE_MAX_SPEED;
  const cellsPerSecond = Math.min(limit, Math.max(PROJECTILE_MIN_SPEED, weapon.projectile_speed));
  return Math.max(0.1, 250 / cellsPerSecond);
}

// Avança o projétil em frações de célula. Parede, rocha, bandeira, borda ou o
// fim do alcance o param, sem quebrar nada. Devolve false quando ele some.
function advance(cave: Cave, projectile: Projectile, distance = 0.25): boolean {
  const radians = (projectile.angle * Math.PI) / 180;
  const next = {
    x: projectile.position.x + Math.cos(radians) * distance,
    y: projectile.position.y + Math.sin(radians) * distance,
  };
  const along = { x: Math.round(next.x), y: Math.round(next.y) };
  const here = { x: Math.round(projectile.position.x), y: Math.round(projectile.position.y) };
  // Na diagonal, quina fechada: o tiro para na parede de lado (do telhado ele passa por cima de tudo).
  const { owner, team } = shooterOf(cave, projectile);
  const cellPosition = (!projectile.fromRoof && cornerWall(cave, here, along, projectile.angle, owner?.position)) || along;
  // Do telhado o tiro passa por cima das paredes; só a borda do mapa para.
  const ground = terrainAt(cave, cellPosition.x, cellPosition.y);
  const cell = projectile.fromRoof && ground !== undefined && ground !== "X" ? "." : ground;
  projectile.remaining = Math.max(0, projectile.remaining - distance);

  // Do chão, quem está no telhado (por cima das paredes da casa) é atingido antes de a parede parar o tiro.
  const roofEnemy = team && !projectile.fromRoof && enemyNear(cave, projectile, { owner, team }, next, 1);
  if (roofEnemy) {
    hitWith(cave, projectile, owner, roofEnemy);
    return false;
  }
  // Parede, rocha, construção ou borda param o tiro. Tiro não quebra bloco: isso é do soco, da picareta e do C4.
  if (!isOpenGround(cell)) {
    arrowHit(cave, projectile, projectile.position);
    return false;
  }
  // Inimigo ao alcance da largura do tiro leva o dano e para o projétil (o aliado, o tiro atravessa).
  const enemy = team && enemyNear(cave, projectile, { owner, team }, next);
  if (enemy) {
    hitWith(cave, projectile, owner, enemy);
    return false;
  }
  projectile.position = next;
  return projectile.remaining > 0;
}

// O tiro nasce onde o boneco está de verdade (não na célula arredondada) e na altura
// da mão, um pouco acima do centro da célula: sai da pistola, não de baixo dela.
const MUZZLE_LIFT = 0.25;
function muzzleOf(player: CavePlayer): { x: number; y: number } {
  return { x: player.exact.x, y: player.exact.y - MUZZLE_LIFT };
}

// Dispara a arma de distância selecionada: gasta 1 tiro e solta o projétil,
// que já aparece à frente do boneco. Quem chama confere o intervalo.
// `boost` (arco com a corda puxada): multiplica o alcance e a velocidade da flecha.
export function fire(cave: Cave, player: CavePlayer, now: number, boost?: { range: number; speed: number }): FireResult {
  const slot = player.slots[player.selectedSlot];
  if (slot) finishAutoReload(player, slot, now);
  const unlimited = cheatOn(player, "infiniteAmmo");
  if (!slot || (slot.ammo <= 0 && !unlimited)) return "no-ammo";
  if (!unlimited) slot.ammo -= 1;
  // Arco (be15): a carga acabou, a recarga automática começa agora.
  if (slot.ammo === 0 && slot.weapon.autoReload) slot.reloadAt = now + (slot.weapon.reloadMs ?? 0);

  const stepMs = stepMsFor(slot.weapon) / (boost?.speed ?? 1);
  const start = muzzleOf(player);
  // Shotgun: vários chumbos em leque (pellets.ts); o resto, um tiro só na mira.
  // be48: Pistola e Sniper espalham andando (spread.ts).
  const aimed = aimingScope(player) !== undefined;
  const pushed = new Set<string>();
  for (const angle of pelletAngles(slot.weapon, shotAngle(cave, player, slot.weapon, player.aimAngle, now), aimed)) {
    const projectile: Projectile = {
      id: nextProjectileId++,
      ownerId: player.id,
      position: { ...start },
      ...{ start, aimed, pushed },
      fromRoof: player.floor === 1,
      from: { ...player.position },
      direction: directionForAngle(angle),
      angle,
      // O tiro anda `max_range - 1` células; o arco puxado multiplica essa distância.
      remaining: Math.max(0, (slot.weapon.max_range - 1) * (boost?.range ?? 1)),
      stepMs,
      nextStepAt: now + stepMs,
      weaponType: slot.weapon.weapon_type,
      weapon: slot.weapon,
    };
    if (advance(cave, projectile, 1)) cave.projectiles.push(projectile);
  }
  emitSound(cave, slot.weapon.name === "Arco" ? "flecha-voo" : "tiro", player.exact);
  return "shot";
}

// be39: a torreta solta uma bala (a da pistola: velocidade e largura dela) de `at`, na direção
// `angle`, valendo pelo `team` dela. A bala anda até `weapon.max_range` células.
export function fireFromTurret(cave: Cave, turret: { ownerId: string; team: Team; at: Position }, weapon: Weapon, angle: number, now: number): void {
  const stepMs = stepMsFor(weapon);
  const projectile: Projectile = {
    id: nextProjectileId++,
    ownerId: turret.ownerId,
    team: turret.team,
    position: { ...turret.at },
    start: { ...turret.at },
    from: { ...turret.at },
    direction: directionForAngle(angle),
    angle,
    remaining: weapon.max_range,
    stepMs,
    nextStepAt: now + stepMs,
    weaponType: weapon.weapon_type,
    weapon,
  };
  if (advance(cave, projectile, 1)) cave.projectiles.push(projectile);
}

// Recarga automática (Arco, be15): chegou a hora, paga `ammo_cost` e enche a
// carga. Sem materiais, a recarga é cancelada e a arma fica vazia (R tenta de
// novo). Devolve true se a carga ou os materiais mudaram.
function finishAutoReload(player: CavePlayer, slot: WeaponSlot, now: number): boolean {
  if (slot.reloadAt === undefined || now < slot.reloadAt) return false;
  slot.reloadAt = undefined;
  if (player.points < slot.weapon.ammo_cost) return false;
  player.points -= slot.weapon.ammo_cost;
  slot.ammo = slot.weapon.ammo_capacity;
  return true;
}

// Termina as recargas automáticas que já deram a hora. Devolve true se alguma terminou.
export function stepAutoReloads(cave: Cave, now: number): boolean {
  let changed = false;
  for (const player of cave.players.values()) {
    for (const slot of [...player.slots, ...player.backpack]) {
      if (slot && finishAutoReload(player, slot, now)) changed = true;
    }
  }
  return changed;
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

// Tecla R: enche a carga da arma de distância selecionada. Pistola, shotgun e sniper gastam
// munição (uma por tiro que falta, da leve, média e pesada): com menos munição do que falta, a
// carga enche só até onde dá; sem nenhuma, não recarrega. Arco e C4 pagam `ammo_cost` materiais
// (o C4, também `ammoIndustrialCost` de material industrial, be32). Carga cheia não cobra. Arma
// com `reloadMs` (Pistola) fica esse tempo sem disparar depois de recarregar.
export function reload(cave: Cave, id: string, now = 0): ReloadResult {
  const player = cave.players.get(id);
  const slot = player?.slots[player.selectedSlot];
  if (!player || !slot || !isReady(slot) || !isRanged(slot.weapon)) return "not-ranged";
  if (slot.ammo >= slot.weapon.ammo_capacity) return "full";
  const paid = payReload(player, slot);
  if (paid !== "ok") return paid;
  if (slot.weapon.reloadMs) player.reloadReadyAt = now + slot.weapon.reloadMs;
  return "reloaded";
}

// Cobra a recarga e põe os tiros na arma; devolve o motivo se não deu.
function payReload(player: CavePlayer, slot: WeaponSlot): "ok" | "no-matter" | "no-industrial" | "no-ammo" {
  const { ammoType, ammo_capacity: capacity } = slot.weapon;
  if (ammoType) {
    const missing = capacity - slot.ammo;
    const loaded = cheatOn(player, "infiniteAmmo") ? missing : Math.min(missing, player.ammoStock[ammoType]);
    if (loaded <= 0) return "no-ammo";
    if (!cheatOn(player, "infiniteAmmo")) player.ammoStock[ammoType] -= loaded;
    slot.ammo += loaded;
    return "ok";
  }
  const industrialCost = slot.weapon.ammoIndustrialCost ?? 0;
  if (player.points < slot.weapon.ammo_cost) return "no-matter";
  if (player.industrial < industrialCost) return "no-industrial";
  player.points -= slot.weapon.ammo_cost;
  player.industrial -= industrialCost;
  slot.ammo = capacity;
  return "ok";
}
