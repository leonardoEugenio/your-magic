import {
  type Cave,
  type CaveMap,
  type CavePlayer,
  type Direction,
  type Position,
  MOVE_COOLDOWN_MS,
  SLOT_COUNT,
  punchSlot,
} from "@/app/types/cave";
import { gainMatter } from "@/app/game/forge";
import { autoHit } from "@/app/game/melee";
import { isReady } from "@/app/types/weapon";
import type { Team } from "@/app/types/room";

// A base é uma área de 5 × 5 com a bandeira no centro.
const BASE_RADIUS = 2;

const STEP: Record<Direction, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export type MoveResult = "moved" | "punched" | "blocked" | "too-soon" | "unknown-player";
export type AttackResult = "broke" | "swung" | "no-weapon" | "too-soon" | "unknown-player";

// Recebe o mapa já gerado (generateMap, em app/game/map.ts) para manter estas regras puras.
export function createCave(map: CaveMap): Cave {
  return { map, players: new Map(), projectiles: [] };
}

function cellAt(map: CaveMap, x: number, y: number) {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return undefined;
  return map.cells[y * map.width + x];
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

export function removePlayer(cave: Cave, id: string): void {
  cave.players.delete(id);
}

// Vira o boneco para `direction` e anda se a célula à frente for caminho.
// Parede, rocha, bandeira ou borda só bloqueiam: quebrar é com `attack`.
export function move(cave: Cave, id: string, direction: Direction, now: number): MoveResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  player.facing = direction;

  const target = {
    x: player.position.x + STEP[direction].x,
    y: player.position.y + STEP[direction].y,
  };
  const cell = cellAt(cave.map, target.x, target.y);
  if (cell === "#") {
    const hit = autoHit(cave, player, target, now);
    return hit === "no-melee" ? "blocked" : hit;
  }
  if (cell !== ".") return "blocked";
  if (now - player.lastMoveAt < MOVE_COOLDOWN_MS) return "too-soon";

  player.position = target;
  player.lastMoveAt = now;
  player.steps += 1;
  return "moved";
}

// Bate com a arma pronta do espaço selecionado na direção para onde o boneco
// olha, com o intervalo dela. O golpe segue até o alcance (max_range) e para na
// primeira célula que não é caminho: se for parede (#), quebra e dá 1 ponto de
// matéria (que enche a arma em construção, se houver). Sai mesmo no ar.
export function attack(cave: Cave, id: string, now: number): AttackResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  const slot = player.slots[player.selectedSlot];
  if (!slot || !isReady(slot)) return "no-weapon";
  const weapon = slot.weapon;
  if (now - player.lastPunchAt < weapon.cooldown) return "too-soon";

  player.lastPunchAt = now;
  player.punches += 1;

  for (let distance = 1; distance <= weapon.max_range; distance++) {
    const x = player.position.x + STEP[player.facing].x * distance;
    const y = player.position.y + STEP[player.facing].y * distance;
    const cell = cellAt(cave.map, x, y);
    if (cell === ".") continue;
    if (cell !== "#") return "swung";
    cave.map.cells[y * cave.map.width + x] = ".";
    gainMatter(player);
    return "broke";
  }
  return "swung";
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
