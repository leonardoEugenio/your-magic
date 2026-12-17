import type { Cave, CavePlayer, CellChar } from "@/app/types/cave";
import { SLOT_COUNT, punchSlot } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

const WIDTH = 60;
const HEIGHT = 40;

export function makePlayer(id: string, team: Team, x: number, y: number): CavePlayer {
  return {
    id, username: id, team, position: { x, y }, exact: { x, y }, points: 0, facing: "right", aimAngle: 0, lookAngle: 0,
    slots: [punchSlot(), ...Array<null>(SLOT_COUNT - 1).fill(null)], selectedSlot: 0, steps: 0, punches: 0,
    purchases: 0, lastMoveAt: 0, moveTokens: 0, walked: 0, inputSeq: 0, lastPunchAt: 0, health: 100, dashes: 0, reloadReadyAt: -Infinity,
    floor: 0, industrial: 0,
  };
}

export function makeCave(fill: CellChar, players: CavePlayer[]): Cave {
  const cells: CellChar[] = [];
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const border = x === 0 || y === 0 || x === WIDTH - 1 || y === HEIGHT - 1;
      cells.push(border ? "X" : fill);
    }
  }
  return {
    map: { width: WIDTH, height: HEIGHT, cells, flags: { vermelho: { x: 5, y: 20 }, azul: { x: 54, y: 20 } } },
    players: new Map(players.map((p) => [p.id, p])), projectiles: [], explosions: [], charges: [], wallDamage: new Map(),
    structures: new Map(), houses: [], notices: [],
  };
}

export function setCell(cave: Cave, x: number, y: number, cell: CellChar): void {
  cave.map.cells[y * cave.map.width + x] = cell;
}
