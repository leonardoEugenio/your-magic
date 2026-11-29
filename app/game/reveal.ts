import { viewChar } from "@/app/game/blocks";
import { mapCell } from "@/app/game/line-of-sight";
import type { Cave } from "@/app/types/cave";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

// Modo de teste "ver tudo": o jogador enxerga o mapa inteiro, todas as
// construções e todos os jogadores, por cima de paredes e sem sombra. Só
// existe em desenvolvimento; num servidor de produção a mensagem é ignorada.

export const revealAllowed = () => process.env.NODE_ENV !== "production";

const HIDDEN = " ";

// O mapa inteiro, linha a linha, em coordenadas absolutas (como as linhas de visão).
export function fullMapRows(cave: Cave): string[] {
  const rows: string[] = [];
  for (let y = 0; y < cave.map.height; y++) {
    let line = "";
    for (let x = 0; x < cave.map.width; x++) {
      const cell = mapCell(cave, x, y);
      line += cell === null ? HIDDEN : viewChar(cell);
    }
    rows.push(line);
  }
  return rows;
}

// A janela 21 × 15 em volta do jogador, sem nenhuma célula escondida.
export function revealedWindow(cave: Cave, originX: number, originY: number): string[] {
  const rows: string[] = [];
  for (let row = 0; row < VIEW_HEIGHT; row++) {
    let line = "";
    for (let col = 0; col < VIEW_WIDTH; col++) {
      const cell = mapCell(cave, originX + col, originY + row);
      line += cell === null ? HIDDEN : viewChar(cell);
    }
    rows.push(line);
  }
  return rows;
}
