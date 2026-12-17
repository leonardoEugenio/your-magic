import { createCave, move, spawnPlayer, type MoveResult } from "@/app/game/cave";
import { MOVE_STEP_MS } from "@/app/game/body";
import { type Cave, type CaveMap, type CavePlayer, type CellChar, WALL_HEALTH } from "@/app/types/cave";

// Mapa pequeno montado à mão (sem depender do gerador): borda de rocha, miolo de
// parede e bases 5×5 em volta de (4,4) (vermelha) e (14,4) (azul).
function buildMap(): CaveMap {
  const width = 20;
  const height = 9;
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      cells.push(border ? "X" : "#");
    }
  }
  const flags = { vermelho: { x: 4, y: 4 }, azul: { x: 14, y: 4 } };
  for (const [team, flag] of Object.entries(flags)) {
    for (let y = flag.y - 2; y <= flag.y + 2; y++) {
      for (let x = flag.x - 2; x <= flag.x + 2; x++) {
        cells[y * width + x] = ".";
      }
    }
    cells[flag.y * width + flag.x] = team === "vermelho" ? "r" : "b";
  }
  return { width, height, cells, flags };
}

export function setCell(map: CaveMap, x: number, y: number, c: CellChar) {
  map.cells[y * map.width + x] = c;
}

// Parede já rachada: falta um golpe de dano 1 para quebrar (be11).
export function setCrackedWall(cave: Cave, x: number, y: number) {
  setCell(cave.map, x, y, "#");
  cave.wallDamage.set(y * cave.map.width + x, WALL_HEALTH - 1);
}

export const getCell = (map: CaveMap, x: number, y: number) => map.cells[y * map.width + x];

// Caverna sem as casas iniciais (fase B): createCave levanta a casa em volta
// de cada bandeira e limpa o quintal, o que apagaria as paredes deste mapa.
// Os testes daqui são das regras de sempre, no mapa montado à mão.
export function caveWithoutHouses(map: CaveMap): Cave {
  const cells = [...map.cells];
  const cave = createCave(map);
  map.cells.splice(0, cells.length, ...cells);
  cave.structures.clear();
  cave.houses = [];
  cave.stations = [];
  // be47: sem casas, sem os espantalhos de teste que ficam ao lado delas.
  cave.players.clear();
  return cave;
}

export function setup() {
  const cave = caveWithoutHouses(buildMap());
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  return { cave, p1 };
}

// Movimento livre (posição contínua): cada pedido de passo anda 1/4 de célula
// (5 células por segundo, um passo a cada MOVE_STEP_MS).
const STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
export type StepDirection = keyof typeof STEP;

export function step(cave: Cave, id: string, direction: StepDirection, now: number): MoveResult {
  const [dx, dy] = STEP[direction];
  return move(cave, id, dx, dy, now);
}

// Anda uma célula inteira: 4 passos, um a cada MOVE_STEP_MS a partir de `now`.
// Devolve o resultado de cada passo.
export function walkCell(cave: Cave, id: string, direction: StepDirection, now: number): MoveResult[] {
  return [0, 1, 2, 3].map((i) => step(cave, id, direction, now + i * MOVE_STEP_MS));
}

// Põe o boneco no centro da célula (célula e posição contínua juntas).
export function place(player: CavePlayer, x: number, y: number): void {
  player.position = { x, y };
  player.exact = { x, y };
}
