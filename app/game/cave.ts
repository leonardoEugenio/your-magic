import {
  type Cave,
  type CaveMap,
  type CavePlayer,
  MAX_HEALTH,
  MOVE_BURST_STEPS,
  SLOT_COUNT,
  punchSlot,
} from "@/app/types/cave";
import { angleForDirection, cellAt, directionForAngle } from "@/app/game/grid";
import { facingFor, MOVE_STEP_MS, stepBody } from "@/app/game/body";
import { autoHit, isPunch, punchBlockResting, strike } from "@/app/game/melee";
import { plant } from "@/app/game/charge";
import { collectMiner } from "@/app/game/miner";
import { isBreakable } from "@/app/game/blocks";
import { fire } from "@/app/game/projectile";
import { findSpawn } from "@/app/game/spawn";
import { isRanged, isReady } from "@/app/types/weapon";
import type { Team } from "@/app/types/room";

export type MoveResult = "moved" | "punched" | "blocked" | "too-soon" | "unknown-player";
// "shot": a arma de distância soltou um projétil · "no-ammo": sem munição.
export type AttackResult = "broke" | "cracked" | "swung" | "shot" | "planted" | "no-ammo" | "no-weapon" | "too-soon" | "unknown-player";

// Recebe o mapa já gerado (generateMap, em app/game/map.ts) para manter estas regras puras.
export function createCave(map: CaveMap): Cave {
  const cave: Cave = { map, players: new Map(), projectiles: [], charges: [], wallDamage: new Map(), explosions: [] };
  // O relógio da mineradora começa no primeiro passo de alguém (since 0 = agora).
  if (map.miner) cave.miner = { position: { ...map.miner }, since: 0 };
  return cave;
}


export function spawnPlayer(cave: Cave, id: string, username: string, team: Team): CavePlayer {
  const spawn = findSpawn(cave, team);
  const player: CavePlayer = {
    id,
    username,
    team,
    position: spawn,
    exact: { ...spawn },
    points: 0,
    industrial: 0,
    facing: team === "vermelho" ? "right" : "left",
    aimAngle: team === "vermelho" ? 0 : 180,
    lookAngle: team === "vermelho" ? 0 : 180,
    slots: [punchSlot(), ...Array<null>(SLOT_COUNT - 1).fill(null)],
    selectedSlot: 0,
    steps: 0,
    punches: 0,
    forges: 0,
    lastMoveAt: -Infinity,
    moveTokens: MOVE_BURST_STEPS,
    walked: 0,
    inputSeq: 0,
    lastPunchAt: -Infinity,
    health: MAX_HEALTH,
    dashes: 0,
    reloadReadyAt: -Infinity,
    dashAngle: 0,
  };
  cave.players.set(id, player);
  return player;
}

// Reaparece na base do novo time, mantendo os pontos de matéria e as armas.
export function switchTeam(cave: Cave, id: string, team: Team): CavePlayer | undefined {
  const player = cave.players.get(id);
  if (!player) return undefined;
  player.team = team;
  player.position = findSpawn(cave, team, id);
  player.exact = { ...player.position };
  return player;
}

// Menor mudança de mira que vale a pena mostrar aos outros (be15).
export const LOOK_MIN_CHANGE = 1;

// Para onde o rosto olha (be15): só aparência. Não mexe na direção do passo
// (`facing`), na mira dos golpes (`aimAngle`) nem em nenhuma outra regra.
// Devolve true se mudou o bastante para os outros verem.
export function look(cave: Cave, id: string, angle: number): boolean {
  const player = cave.players.get(id);
  if (!player || !Number.isFinite(angle)) return false;
  const difference = Math.abs((((angle - player.lookAngle) % 360) + 540) % 360 - 180);
  if (difference < LOOK_MIN_CHANGE) return false;
  player.lookAngle = angle;
  return true;
}

export function removePlayer(cave: Cave, id: string): void {
  cave.players.delete(id);
  // Os C4 de quem sai somem sem explodir.
  cave.charges = cave.charges.filter((charge) => charge.ownerId !== id);
}

// Um passo de movimento livre (be15), com dx e dy valendo -1, 0 ou 1: anda um
// quarto de célula, deslizando pelas paredes. Empurrando uma parede com arma
// corpo a corpo pronta, bate nela (golpe automático). Rocha, bandeira e borda
// só bloqueiam; quebrar é com o ataque. Os passos vêm a cada 50 ms, e pedidos
// que chegam juntos pela rede usam os passos guardados.
export function move(cave: Cave, id: string, dx: number, dy: number, now: number, seq = 0): MoveResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";
  player.inputSeq = Math.max(player.inputSeq, seq);
  if (dx === 0 && dy === 0) return "blocked";

  const refill = Number.isFinite(player.lastMoveAt) ? (now - player.lastMoveAt) / MOVE_STEP_MS : MOVE_BURST_STEPS;
  player.moveTokens = Math.min(MOVE_BURST_STEPS, player.moveTokens + Math.max(0, refill));
  player.lastMoveAt = now;
  if (player.moveTokens < 1) return "too-soon";
  player.moveTokens -= 1;

  player.facing = facingFor(dx, dy, player.facing);
  const solid = (x: number, y: number) => cellAt(cave.map, x, y) !== ".";
  const { at, push } = stepBody(player.exact, dx, dy, solid);
  const walked = Math.hypot(at.x - player.exact.x, at.y - player.exact.y);
  player.exact = at;
  player.position = { x: Math.round(at.x), y: Math.round(at.y) };
  player.walked += walked;
  // As pernas trocam a cada meia célula andada.
  while (player.walked >= 0.5) {
    player.walked -= 0.5;
    player.steps += 1;
  }

  collectMiner(cave, player, now);

  if (push && isBreakable(cellAt(cave.map, push.cell.x, push.cell.y))) {
    player.facing = push.direction;
    const hit = autoHit(cave, player, push.cell, now);
    if (hit === "punched") return "punched";
  }
  return walked > 0 ? "moved" : "blocked";
}

// Bate com a arma pronta do espaço selecionado na direção para onde o boneco
// olha, com o intervalo dela. Arma de distância solta um projétil e gasta 1
// tiro. Soco e corpo a corpo batem na hora (ver strike em melee.ts).
export function attack(cave: Cave, id: string, now: number, angle?: number): AttackResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  const slot = player.slots[player.selectedSlot];
  if (!slot || !isReady(slot)) return "no-weapon";
  if (now - player.lastPunchAt < slot.weapon.cooldown || now < player.reloadReadyAt) return "too-soon";
  if (punchBlockResting(player, slot.weapon, now)) return "too-soon";
  player.aimAngle = angle ?? angleForDirection(player.facing);
  player.facing = directionForAngle(player.aimAngle);
  player.lookAngle = player.aimAngle;
  if (slot.weapon.plantable) {
    if (plant(cave, player) === "no-ammo") return "no-ammo";
    player.lastPunchAt = now;
    player.punches += 1;
    player.hitAngle = player.aimAngle;
    return "planted";
  }
  if (isRanged(slot.weapon) && fire(cave, player, now) === "no-ammo") return "no-ammo";

  player.lastPunchAt = now;
  player.punches += 1;
  player.hitAngle = player.aimAngle;
  if (isRanged(slot.weapon)) return "shot";
  const result = strike(cave, player, slot.weapon, player.aimAngle);
  if (isPunch(slot.weapon) && (result === "broke" || result === "cracked")) player.punchBlockAt = now;
  return result;
}

// Seleciona o espaço da barra (0 a 8). Devolve true se a seleção mudou.
export function selectSlot(cave: Cave, id: string, slot: number): boolean {
  const player = cave.players.get(id);
  if (!player || !Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) return false;
  const changed = player.selectedSlot !== slot;
  player.selectedSlot = slot;
  return changed;
}

// Passa para o próximo (+1) ou o anterior (-1) espaço, com volta do 9 ao 1 e do 1 ao 9.
export function cycleSlot(cave: Cave, id: string, delta: 1 | -1): boolean {
  const player = cave.players.get(id);
  if (!player) return false;
  return selectSlot(cave, id, (player.selectedSlot + delta + SLOT_COUNT) % SLOT_COUNT);
}
