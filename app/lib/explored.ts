import type { CellChar, PlayerView } from "@/app/types/cave";

// Memória do que o jogador já viu, indexada pela célula do mapa ("x,y").
// Fica só no navegador (some ao recarregar) e guarda cada célula como ela
// estava da última vez que foi vista. Nunca guarda jogadores.
export type Explored = ReadonlyMap<string, CellChar>;

export const EMPTY_EXPLORED: Explored = new Map();

export function cellKey(x: number, y: number): string {
  return `${x},${y}`;
}

// Memória com as células visíveis desta view (as antigas continuam). Sem
// nenhuma célula nova ou mudada, devolve a mesma memória (não copia o mapa,
// que cresce conforme o jogador explora). `sightKnown`: a visão do mapa desta
// view já foi guardada (é a mesma da view anterior), então não é relida.
export function rememberView(explored: Explored, view: PlayerView, sightKnown = false): Explored {
  // Cheat "ver tudo": o que ele mostra não conta como explorado.
  if (view.reveal) return explored;
  let next: Map<string, CellChar> | null = null;
  view.rows.forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      if (char === " ") return;
      const key = cellKey(view.origin.x + x, view.origin.y + y);
      if (explored.get(key) === char) return;
      next ??= new Map(explored);
      next.set(key, char as CellChar);
    });
  });
  if (!sightKnown) view.sightRows?.forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      if (char === " ") return;
      const key = cellKey(x, y);
      if (explored.get(key) === char) return;
      next ??= new Map(explored);
      next.set(key, char as CellChar);
    });
  });
  return next ?? explored;
}

// A memória do time como chega do servidor: uma linha por fileira do mapa, espaço = nunca visto.
export function exploredFromRows(rows: string[]): Explored {
  const explored = new Map<string, CellChar>();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== " ") explored.set(cellKey(x, y), row[x] as CellChar);
  });
  return explored;
}
