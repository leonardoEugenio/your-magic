import { cellHash } from "@/app/lib/cave-art";
import { randomInt } from "@/app/lib/random";
import type { Position, Yard } from "@/app/types/cave";

// Ferro-velho da mineradora: a mineradora ocupa 2 × 2 células e é cercada por
// uma área aberta com YARD_MARGIN células livres de cada lado (12 × 12), sem
// bloco nem minério. Dentro dela ficam obstáculos de sucata ("S") e postes de
// luz. Lógica pura: o servidor gera e a tela usa as mesmas contas.

export const YARD_MARGIN = 5;
export const MINER_SIZE = 2;
export const YARD_SIZE = MINER_SIZE + 2 * YARD_MARGIN;
const LAMP_COUNT = 4;
const OBSTACLE_COUNT = 10;

export const yardAround = (miner: Position): Yard => ({ x: miner.x - YARD_MARGIN, y: miner.y - YARD_MARGIN, w: YARD_SIZE, h: YARD_SIZE });

export const inYard = (yard: Yard, x: number, y: number) => x >= yard.x && y >= yard.y && x < yard.x + yard.w && y < yard.y + yard.h;

export const onMiner = (miner: Position, x: number, y: number) => x >= miner.x && y >= miner.y && x < miner.x + MINER_SIZE && y < miner.y + MINER_SIZE;

// Qual obstáculo de sucata é poste de luz, e de que cor: pela posição, igual no servidor e na tela.
export const isLamp = (x: number, y: number) => cellHash(x, y, 77) % 3 === 0;
export const lampColor = (x: number, y: number): "laranja" | "ciano" => (cellHash(x, y, 78) % 2 === 0 ? "laranja" : "ciano");

// Onde se encaixa a bateria, em coordenadas contínuas: o meio da face de baixo da mineradora.
export const dockPoint = (miner: Position) => ({ x: miner.x + 0.5, y: miner.y + 1.5 });

const chebyshev = (a: Position, b: Position) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Sorteia os obstáculos: longe das bordas da área (sobra caminho em volta) e a
// 3 células ou mais da mineradora (a frente dela, onde se encaixa a bateria,
// fica livre). Postes de luz espaçados; sucata comum espaçada de 2 em 2.
export function layoutYard(yard: Yard, miner: Position, random: () => number): { obstacles: Position[]; lamps: Position[] } {
  const free: Position[] = [];
  for (let y = yard.y + 2; y < yard.y + yard.h - 2; y++) {
    for (let x = yard.x + 2; x < yard.x + yard.w - 2; x++) {
      const nearMachine = Math.max(Math.max(miner.x - x, x - (miner.x + 1)), Math.max(miner.y - y, y - (miner.y + 1))) < 3;
      if (!nearMachine) free.push({ x, y });
    }
  }
  const pick = (pool: Position[], count: number, gap: number, chosen: Position[]) => {
    const rest = [...pool];
    const result: Position[] = [];
    while (rest.length > 0 && result.length < count) {
      const [spot] = rest.splice(randomInt(random, 0, rest.length - 1), 1);
      if ([...chosen, ...result].every((other) => chebyshev(other, spot) >= gap)) result.push(spot);
    }
    return result;
  };
  const lamps = pick(free.filter((cell) => isLamp(cell.x, cell.y)), LAMP_COUNT, 4, []);
  const others = pick(free.filter((cell) => !isLamp(cell.x, cell.y)), OBSTACLE_COUNT, 2, lamps);
  return { obstacles: [...lamps, ...others], lamps };
}
