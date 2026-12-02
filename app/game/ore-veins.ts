import { zoneAt } from "@/app/game/blocks";
import type { CaveMap, CellChar, Position } from "@/app/types/cave";

// Minério industrial do gerador do mapa (be19), em veias (be50). Lógica pura.

// Fração das paredes de cada zona onde começa uma veia. Cada veia tem em média
// ~1,8 minério: o total fica perto de 2,9% das paredes da base e de 5,9% das
// do meio (a pedido do usuário, bem mais que os 0,5% e 2% de antes das veias).
export const ORE_RATIO = { base: 0.017, meio: 0.034 };
// Chance de um vizinho do primeiro minério da veia virar minério (na base é
// metade, para as veias de lá serem menores), e por quanto ela é dividida a
// cada geração.
export const VEIN_START_CHANCE = { base: 0.075, meio: 0.15 };
export const VEIN_DECAY = 1.5;

// Em cima, embaixo, esquerda, direita (diagonal não conta).
const SIDES: Position[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

const isWall = (cell: CellChar) => cell === "#" || cell === "D";
const isInterior = (map: CaveMap, x: number, y: number) => x >= 1 && y >= 1 && x < map.width - 1 && y < map.height - 1;

// O minério nasce no lugar de parede: raro na base, menos raro no meio. Cada
// um que nasce assim começa uma veia.
export function scatterOre(map: CaveMap, random: () => number) {
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      const index = y * map.width + x;
      if (!isWall(map.cells[index]) || random() >= ORE_RATIO[zoneAt(map, x)]) continue;
      map.cells[index] = "i";
      growVein(map, { x, y }, random, VEIN_START_CHANCE[zoneAt(map, x)]);
    }
  }
}

// Chance de um vizinho virar minério: `startChance` em volta do primeiro da
// veia (geração 1), e cada geração seguinte divide por 1,5. No meio: 15%, 10%,
// 6,67%, 4,44%…; na base: 7,5%, 5%, 3,33%…
export function veinChance(generation: number, startChance = VEIN_START_CHANCE.meio): number {
  return startChance / VEIN_DECAY ** (generation - 1);
}

// A veia cresce geração por geração a partir do minério `start`: cada parede
// de lado de um minério da geração é sorteada na chance dela. Só parede (roxa
// ou escura) vira minério. A chance inicial é a da zona onde a veia começou.
export function growVein(map: CaveMap, start: Position, random: () => number, startChance = VEIN_START_CHANCE.meio) {
  let current: Position[] = [start];
  for (let generation = 1; current.length > 0; generation++) {
    const chance = veinChance(generation, startChance);
    current = current.flatMap((ore) => SIDES.map((side) => ({ x: ore.x + side.x, y: ore.y + side.y })))
      .filter((cell) => sprouts(map, cell, chance, random));
  }
}

// A parede em `cell` vira minério se o sorteio sair abaixo da chance.
function sprouts(map: CaveMap, cell: Position, chance: number, random: () => number): boolean {
  if (!isInterior(map, cell.x, cell.y)) return false;
  const index = cell.y * map.width + cell.x;
  if (!isWall(map.cells[index]) || random() >= chance) return false;
  map.cells[index] = "i";
  return true;
}
