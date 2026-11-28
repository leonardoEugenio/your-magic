"use client";

import { useEffect, useState } from "react";
import type { PlayerView } from "@/app/types/cave";

const DEBRIS_MS = 300;

const cellKey = (x: number, y: number) => `${x}-${y}`;

// Quanto a janela andou entre duas views (movimento livre: pode ser na diagonal).
function stepBetween(previous: PlayerView, current: PlayerView): [number, number] {
  return [current.origin.x - previous.origin.x, current.origin.y - previous.origin.y];
}

// Células que eram parede na view anterior e viraram caminho nesta,
// compensando o passo dado (a janela anda junto com o jogador).
function brokenWalls(previous: PlayerView, current: PlayerView): string[] {
  const [dx, dy] = stepBetween(previous, current);
  const broken: string[] = [];
  current.rows.forEach((row, y) => {
    Array.from(row).forEach((char, x) => {
      if (char === "." && previous.rows[y + dy]?.[x + dx] === "#") broken.push(cellKey(x, y));
    });
  });
  return broken;
}

// Paredes que acabaram de quebrar (em coordenadas da janela), para os destroços.
// O deslize da câmera é do laço de quadros (use-cave-renderer).
export function useCaveMotion(view: PlayerView) {
  const [previous, setPrevious] = useState(view);
  const [breaking, setBreaking] = useState<string[]>([]);

  // Padrão "guardar a view anterior no estado": compara ainda na renderização.
  if (view !== previous) {
    const [dx, dy] = stepBetween(previous, view);
    const newlyBroken = brokenWalls(previous, view);
    const moved = dx !== 0 || dy !== 0;
    setPrevious(view);
    // Só mexe na lista quando algo mudou, senão o cronômetro dos destroços
    // recomeçaria a cada view (outros jogadores andando) e eles nunca sumiriam.
    if (newlyBroken.length > 0 || (moved && breaking.length > 0)) {
      const shifted = breaking.map((key) => {
        const [x, y] = key.split("-").map(Number);
        return cellKey(x - dx, y - dy);
      });
      setBreaking([...new Set([...shifted, ...newlyBroken])]);
    }
  }

  useEffect(() => {
    if (breaking.length === 0) return;
    const timer = setTimeout(() => setBreaking([]), DEBRIS_MS);
    return () => clearTimeout(timer);
  }, [breaking]);

  return { breaking };
}
