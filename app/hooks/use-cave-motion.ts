"use client";

import { useEffect, useRef, useState } from "react";
import { isBreakable } from "@/app/game/blocks";
import type { CellChar, PlayerView } from "@/app/types/cave";

// Quanto os destroços ficam na tela (be21: 300 → 450 ms, com poeira).
export const DEBRIS_MS = 700;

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

// Destroço guardado no ponto do MAPA (não da janela), com o lote da quebra:
// andar não mexe nele, e cada lote some no seu próprio tempo (be25).
type Debris = BreakingCell & { batch: number };

// Paredes que acabaram de quebrar (em coordenadas da janela), para os destroços.
// O deslize da câmera é do laço de quadros (use-cave-renderer).
export function useCaveMotion(view: PlayerView) {
  const [previous, setPrevious] = useState(view);
  const [debris, setDebris] = useState<Debris[]>([]);
  const [lastBatch, setLastBatch] = useState(0);

  // Padrão "guardar a view anterior no estado": compara ainda na renderização.
  if (view !== previous) {
    const newlyBroken = brokenWalls(previous, view);
    setPrevious(view);
    if (newlyBroken.length > 0) {
      const batch = lastBatch + 1;
      const { x: ox, y: oy } = view.origin;
      setLastBatch(batch);
      setDebris([...debris, ...newlyBroken.map((cell) => ({ ...cell, x: ox + cell.x, y: oy + cell.y, batch }))]);
    }
  }

  // Um cronômetro por lote. Lote novo não cancela o anterior (senão andar ou
  // quebrar de novo esticaria a vida dos destroços para sempre); os que
  // ficarem pendentes são cancelados quando a tela sai.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    if (lastBatch === 0) return;
    const pending = timers.current;
    const timer = setTimeout(() => {
      pending.delete(timer);
      setDebris((list) => list.filter((cell) => cell.batch !== lastBatch));
    }, DEBRIS_MS);
    pending.add(timer);
  }, [lastBatch]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const { x: ox, y: oy } = view.origin;
  const breaking = debris.map(({ x, y, char }) => ({ x: x - ox, y: y - oy, char }));
  return { breaking };
}
