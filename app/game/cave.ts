import {
  type Cave,
  type CaveMap,
  type CavePlayer,
  type Direction,
  type Position,
  MOVE_COOLDOWN_MS,
  SLOT_COUNT,
  STARTING_PUNCH,
} from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// A base é uma área de 5 × 5 com a bandeira no centro.
const BASE_RADIUS = 2;

const STEP: Record<Direction, Position> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export type ActResult = "moved" | "punched" | "blocked" | "too-soon" | "unknown-player";

// Recebe o mapa já gerado (generateMap, em app/game/map.ts) para manter estas regras puras.
export function createCave(map: CaveMap): Cave {
  return { map, players: new Map() };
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
    slots: [STARTING_PUNCH, ...Array<null>(SLOT_COUNT - 1).fill(null)],
    selectedSlot: 0,
    steps: 0,
    punches: 0,
    lastMoveAt: -Infinity,
    lastPunchAt: -Infinity,
  };
  cave.players.set(id, player);
  return player;
}

// Reaparece na base do novo time, mantendo os pontos de construção.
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

// Anda para a célula vazia, ou soca a parede à frente (1 soco quebra 1 parede, +1 ponto).
export function act(cave: Cave, id: string, direction: Direction, now: number): ActResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  const target = {
    x: player.position.x + STEP[direction].x,
    y: player.position.y + STEP[direction].y,
  };
  const cell = cellAt(cave.map, target.x, target.y);

  if (cell === ".") {
    if (now - player.lastMoveAt < MOVE_COOLDOWN_MS) return "too-soon";
    player.position = target;
    player.lastMoveAt = now;
    return "moved";
  }

  if (cell === "#") {
    const weapon = player.slots[player.selectedSlot];
    if (!weapon || now - player.lastPunchAt < weapon.cooldownMs) return "too-soon";
    cave.map.cells[target.y * cave.map.width + target.x] = ".";
    player.points += 1;
    player.lastPunchAt = now;
    return "punched";
  }

  return "blocked"; // rocha da borda, bandeira ou fora do mapa
}
