import { createCave, spawnPlayer } from "@/app/game/cave";
import { type Cave, type CaveMap, type CellChar, WALL_HEALTH } from "@/app/types/cave";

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

export function setup() {
  const cave = createCave(buildMap());
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  return { cave, p1 };
}
