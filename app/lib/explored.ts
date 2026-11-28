import type { CellChar, PlayerView } from "@/app/types/cave";

// Memória do que o jogador já viu, indexada pela célula do mapa ("x,y").
// Fica só no navegador (some ao recarregar) e guarda cada célula como ela
// estava da última vez que foi vista. Nunca guarda jogadores.
export type Explored = ReadonlyMap<string, CellChar>;

export const EMPTY_EXPLORED: Explored = new Map();

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

// Nova memória com as células visíveis desta view (as antigas continuam).
export function rememberView(explored: Explored, view: PlayerView): Explored {
  const next = new Map(explored);
  view.rows.forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      if (char !== " ") next.set(cellKey(view.origin.x + x, view.origin.y + y), char as CellChar);
    });
  });
  return next;
}
