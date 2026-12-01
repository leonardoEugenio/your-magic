"use client";

import { useEffect, useState } from "react";
import type { ItemRef } from "@/app/game/inventory";

// Arrastar e soltar itens do inventário (mouse, caneta ou dedo). Apertou num item e
// mexeu um pouco: começa a arrastar (o ícone segue o ponteiro). Soltou em cima de um
// espaço: a tela pede a troca ao servidor. Soltou fora: nada muda. Sem mexer, é um clique.

export type Dragging = { from: ItemRef; x: number; y: number; moved: boolean };

// Mexer menos que isto é só um clique.
const DRAG_START_PX = 5;

// O espaço (área e posição) debaixo do ponteiro, pelos atributos de cada espaço.
function slotAt(x: number, y: number): ItemRef | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-item-area]");
  if (!element) return null;
  return { area: element.dataset.itemArea as ItemRef["area"], index: Number(element.dataset.itemIndex) };
}

// `onTap`: apertou e soltou sem arrastar (no atalho, troca a arma da mão).
export function useItemDrag(onMove: (from: ItemRef, to: ItemRef) => void, onTap: (at: ItemRef) => void) {
  const [dragging, setDragging] = useState<Dragging | null>(null);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!dragging || !start) return;
    const move = (event: PointerEvent) => {
      const moved = dragging.moved || Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_START_PX;
      setDragging({ ...dragging, x: event.clientX, y: event.clientY, moved });
    };
    const drop = (event: PointerEvent) => {
      const to = slotAt(event.clientX, event.clientY);
      if (dragging.moved && to) onMove(dragging.from, to);
      if (!dragging.moved) onTap(dragging.from);
      setDragging(null);
      setStart(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
    };
  }, [dragging, start, onMove, onTap]);

  return {
    dragging: dragging?.moved ? dragging : null,
    // Apertou o botão esquerdo num item: pode virar um arrasto.
    begin(from: ItemRef, event: React.PointerEvent) {
      if (event.button !== 0) return;
      event.preventDefault();
      setStart({ x: event.clientX, y: event.clientY });
      setDragging({ from, x: event.clientX, y: event.clientY, moved: false });
    },
  };
}
