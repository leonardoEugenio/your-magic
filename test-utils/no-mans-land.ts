import { attack, spawnPlayer } from "@/app/game/cave";
import { yardAround } from "@/app/game/scrap-yard";
import type { CaveMap, CellChar } from "@/app/types/cave";
import { caveWithoutHouses, setCell } from "@/test-utils/cave-fixture";

// Mapa de 160 × 9 como o do jogo (50 colunas de base de cada lado, terra de
// ninguém no meio), todo livre, com bandeiras em (4,4) e (155,4) e uma
// mineradora em (60,4).
function wideMap(): CaveMap {
  const [width, height] = [160, 9];
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  }
  cells[4 * width + 4] = "r";
  cells[4 * width + 155] = "b";
  cells[4 * width + 60] = "M";
  const miner = { x: 60, y: 4 };
  return { width, height, cells, flags: { vermelho: { x: 4, y: 4 }, azul: { x: 155, y: 4 } }, miner, yard: yardAround(miner) };
}

// Jogador vermelho em (59,4) olhando para a direita, colado em (60,4):
// a mineradora, ou o bloco `ahead` no lugar dela.
export function inNoMansLand(ahead: CellChar = "M") {
  // Sem as casas da fase B: a parede da base (7,4) do AC-212 seria a parede da casa.
  const cave = caveWithoutHouses(wideMap());
  const p1 = spawnPlayer(cave, "p1", "merlin", "vermelho");
  p1.position = { x: 59, y: 4 };
  p1.exact = { x: 59, y: 4 };
  setCell(cave.map, 60, 4, ahead);
  return { cave, p1 };
}

export const punches = (cave: ReturnType<typeof inNoMansLand>["cave"], times: number) =>
  Array.from({ length: times }, (_, index) => attack(cave, "p1", (index + 1) * 1000, 0));
export const FOUR_CRACKS = ["cracked", "cracked", "cracked", "cracked"];
