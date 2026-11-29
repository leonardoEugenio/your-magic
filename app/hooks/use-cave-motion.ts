"use client";

import { useEffect, useState } from "react";
import { isBreakable } from "@/app/game/blocks";
import type { CellChar, PlayerView } from "@/app/types/cave";

// Quanto os destroços ficam na tela (be21: 300 → 450 ms, com poeira).
export const DEBRIS_MS = 450;

// Bloco que acabou de quebrar, em coordenadas da janela, e o que ele era
// (parede roxa, bloco escuro ou minério): os destroços saem da cor dele.
export type BreakingCell = { x: number; y: number; char: CellChar };

export const breakingKey = (cell: { x: number; y: number }) => `${cell.x}-${cell.y}`;

// Quanto a janela andou entre duas views (movimento livre: pode ser na diagonal).
function stepBetween(previous: PlayerView, current: PlayerView): [number, number] {
  return [current.origin.x - previous.origin.x, current.origin.y - previous.origin.y];
}

// Células que eram parede na view anterior e viraram caminho nesta,
// compensando o passo dado (a janela anda junto com o jogador).
// Vale para todo bloco quebrável que a tela recebe (be21), não só a parede roxa.
export function brokenWalls(previous: PlayerView, current: PlayerView): BreakingCell[] {
  const [dx, dy] = stepBetween(previous, current);
  const broken: BreakingCell[] = [];
  current.rows.forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      const before = previous.rows[y + dy]?.[x + dx] as CellChar | undefined;
      if (char === "." && isBreakable(before)) broken.push({ x, y, char: before! });
    });
  });
  return broken;
}

// Paredes que acabaram de quebrar (em coordenadas da janela), para os destroços.
// O deslize da câmera é do laço de quadros (use-cave-renderer).
export function useCaveMotion(view: PlayerView) {
  const [previous, setPrevious] = useState(view);
  const [breaking, setBreaking] = useState<BreakingCell[]>([]);

  // Padrão "guardar a view anterior no estado": compara ainda na renderização.
  if (view !== previous) {
    const [dx, dy] = stepBetween(previous, view);
    const newlyBroken = brokenWalls(previous, view);
    const moved = dx !== 0 || dy !== 0;
    setPrevious(view);
    // Só mexe na lista quando algo mudou, senão o cronômetro dos destroços
    // recomeçaria a cada view (outros jogadores andando) e eles nunca sumiriam.
    if (newlyBroken.length > 0 || (moved && breaking.length > 0)) {
      const shifted = breaking.map((cell) => ({ ...cell, x: cell.x - dx, y: cell.y - dy }));
      setBreaking([...shifted, ...newlyBroken]);
    }
  }

  useEffect(() => {
    if (breaking.length === 0) return;
    const timer = setTimeout(() => setBreaking([]), DEBRIS_MS);
    return () => clearTimeout(timer);
  }, [breaking]);

  return { breaking };
}
