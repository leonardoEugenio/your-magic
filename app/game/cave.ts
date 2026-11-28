import {
  type Cave,
  type CaveMap,
  type CavePlayer,
  type Direction,
  type Position,
  MOVE_COOLDOWN_MS,
  MOVE_TOLERANCE_MS,
  SLOT_COUNT,
  punchSlot,
} from "@/app/types/cave";
import { angleForDirection, cellAt, directionForAngle, stepFrom } from "@/app/game/grid";
import { autoHit, strike } from "@/app/game/melee";
import { plant } from "@/app/game/charge";
import { fire } from "@/app/game/projectile";
import { isRanged, isReady } from "@/app/types/weapon";
import type { Team } from "@/app/types/room";

// A base é uma área de 5 × 5 com a bandeira no centro.
const BASE_RADIUS = 2;

export type MoveResult = "moved" | "punched" | "blocked" | "too-soon" | "unknown-player";
// "shot": a arma de distância soltou um projétil · "no-ammo": sem munição.
export type AttackResult = "broke" | "cracked" | "swung" | "shot" | "planted" | "no-ammo" | "no-weapon" | "too-soon" | "unknown-player";

// Recebe o mapa já gerado (generateMap, em app/game/map.ts) para manter estas regras puras.
export function createCave(map: CaveMap): Cave {
  return { map, players: new Map(), projectiles: [], charges: [], wallDamage: new Map() };
}

// Primeira célula de caminho da base (ordem de leitura) sem ninguém,
// ou a primeira delas quando todas estiverem ocupadas.
function findSpawn(cave: Cave, team: Team, ignoreId?: string): Position {
  const flag = cave.map.flags[team];
  const free: Position[] = [];
  for (let y = flag.y - BASE_RADIUS; y <= flag.y + BASE_RADIUS; y++) {
    for (let x = flag.x - BASE_RADIUS; x <= flag.x + BASE_RADIUS; x++) {
      if (cellAt(cave.map, x, y) === ".") free.push({ x, y });
    }
  }
  const others = [...cave.players.values()].filter((p) => p.id !== ignoreId);
  const empty = free.find((c) => !others.some((p) => p.position.x === c.x && p.position.y === c.y));
  return { ...(empty ?? free[0]) };
}

export function spawnPlayer(cave: Cave, id: string, username: string, team: Team): CavePlayer {
  const player: CavePlayer = {
    id,
    username,
    team,
    position: findSpawn(cave, team),
    points: 0,
    facing: team === "vermelho" ? "right" : "left",
    aimAngle: team === "vermelho" ? 0 : 180,
    lookAngle: team === "vermelho" ? 0 : 180,
    slots: [punchSlot(), ...Array<null>(SLOT_COUNT - 1).fill(null)],
    selectedSlot: 0,
    steps: 0,
    punches: 0,
    forges: 0,
    lastMoveAt: -Infinity,
    lastPunchAt: -Infinity,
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

// Vira o boneco para `direction` e anda se a célula à frente for caminho.
// Parede, rocha, bandeira ou borda só bloqueiam: quebrar é com `attack`.
export function move(cave: Cave, id: string, direction: Direction, now: number): MoveResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  player.facing = direction;

  const target = stepFrom(player.position, direction);
  const cell = cellAt(cave.map, target.x, target.y);
  if (cell === "#") {
    const hit = autoHit(cave, player, target, now);
    return hit === "no-melee" ? "blocked" : hit;
  }
  if (cell !== ".") return "blocked";
  if (now - player.lastMoveAt < MOVE_COOLDOWN_MS - MOVE_TOLERANCE_MS) return "too-soon";

  player.position = target;
  // Passo adiantado: o relógio anda os 100 ms inteiros, e o próximo passo
  // espera o que este adiantou. Passo atrasado não acumula crédito.
  player.lastMoveAt = Math.max(now, player.lastMoveAt + MOVE_COOLDOWN_MS);
  player.steps += 1;
  return "moved";
}

// Bate com a arma pronta do espaço selecionado na direção para onde o boneco
// olha, com o intervalo dela. Arma de distância solta um projétil e gasta 1
// tiro. Soco e corpo a corpo batem na hora (ver strike em melee.ts).
export function attack(cave: Cave, id: string, now: number, angle?: number): AttackResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  const slot = player.slots[player.selectedSlot];
  if (!slot || !isReady(slot)) return "no-weapon";
  if (now - player.lastPunchAt < slot.weapon.cooldown) return "too-soon";
  player.aimAngle = angle ?? angleForDirection(player.facing);
  player.facing = directionForAngle(player.aimAngle);
  player.lookAngle = player.aimAngle;
  if (slot.weapon.plantable) {
    if (plant(cave, player) === "no-ammo") return "no-ammo";
    player.lastPunchAt = now;
    player.punches += 1;
    return "planted";
  }
  if (isRanged(slot.weapon) && fire(cave, player, now) === "no-ammo") return "no-ammo";

  player.lastPunchAt = now;
  player.punches += 1;
  if (isRanged(slot.weapon)) return "shot";
  return strike(cave, player, slot.weapon, player.aimAngle);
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
