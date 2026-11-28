"use client";

import { useEffect, useState } from "react";
import type { Direction, PlayerView } from "@/app/types/cave";

const DEBRIS_MS = 300;

const STEP: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

const cellKey = (x: number, y: number) => `${x}-${y}`;

// Quanto o jogador andou entre duas views (0 ou 1 célula na direção do passo).
function stepBetween(previous: PlayerView, current: PlayerView): [number, number] {
  return current.self.steps === previous.self.steps ? [0, 0] : STEP[current.self.facing];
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

// A janela andou mais de uma célula (trocou de time, reapareceu): é um salto, não um passo.
function jumped(previous: PlayerView, current: PlayerView): boolean {
  const dx = Math.abs(current.origin.x - previous.origin.x);
  const dy = Math.abs(current.origin.y - previous.origin.y);
  return dx + dy > 1;
}

// Movimento da caverna: se a câmera desliza até a nova posição (passo) ou pula
// direto (salto), e as paredes que acabaram de quebrar (em coordenadas da janela).
export function useCaveMotion(view: PlayerView) {
  const [previous, setPrevious] = useState(view);
  const [breaking, setBreaking] = useState<string[]>([]);
  const [slide, setSlide] = useState(true);

  // Padrão "guardar a view anterior no estado": compara ainda na renderização.
  if (view !== previous) {
    const [dx, dy] = stepBetween(previous, view);
    const newlyBroken = brokenWalls(previous, view);
    const moved = dx !== 0 || dy !== 0;
    setPrevious(view);
    setSlide(!jumped(previous, view));
    // Só mexe na lista quando algo mudou, senão o cronômetro dos destroços
    // recomeçaria a cada view (outros jogadores andando) e eles nunca sumiriam.
    if (newlyBroken.length > 0 || (moved && breaking.length > 0)) {
      const shifted = breaking.map((key) => {
        const [x, y] = key.split("-").map(Number);
        return cellKey(x - dx, y - dy);
      });
      setBreaking([...shifted, ...newlyBroken]);
    }
  }

  useEffect(() => {
    if (breaking.length === 0) return;
    const timer = setTimeout(() => setBreaking([]), DEBRIS_MS);
    return () => clearTimeout(timer);
  }, [breaking]);

  return { breaking, slide };
}
