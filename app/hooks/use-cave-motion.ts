"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { VIEW_HEIGHT, VIEW_WIDTH, type Direction, type PlayerView } from "@/app/types/cave";

const SLIDE_MS = 100;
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

// Movimento da caverna: deslize da grade a cada passo do próprio jogador (com o
// boneco dele segurado no centro) e as paredes que acabaram de quebrar.
export function useCaveMotion(view: PlayerView) {
  const gridRef = useRef<HTMLDivElement>(null);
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
      setBreaking([...shifted, ...newlyBroken]);
    }
  }

  useEffect(() => {
    if (breaking.length === 0) return;
    const timer = setTimeout(() => setBreaking([]), DEBRIS_MS);
    return () => clearTimeout(timer);
  }, [breaking]);

  const steps = view.self.steps;
  const facing = view.self.facing;
  // Só desliza quando o jogador de fato deu um passo (virar parado não desliza).
  const lastSteps = useRef(steps);

  useLayoutEffect(() => {
    if (lastSteps.current === steps) return;
    lastSteps.current = steps;
    const grid = gridRef.current;
    const sprite = grid?.querySelector<HTMLElement>('[data-player="self"]');
    if (!grid || !sprite) return;
    // A nova view já está centrada. A grade parte da posição antiga e volta a 0,
    // e o boneco faz o caminho inverso, então ele fica parado na tela.
    const [dx, dy] = STEP[facing];
    const from = `translate(${(dx * 100) / VIEW_WIDTH}%, ${(dy * 100) / VIEW_HEIGHT}%)`;
    const hold = `translate(${-dx * 100}%, ${-dy * 100}%)`;
    const timing = { duration: SLIDE_MS, easing: "linear" };
    grid.animate([{ transform: from }, { transform: "none" }], { ...timing, id: "cave-slide" });
    sprite.animate([{ transform: hold }, { transform: "none" }], { ...timing, id: "self-hold" });
  }, [steps, facing]);

  return { gridRef, breaking: new Set(breaking) };
}
