"use client";

import { useEffect, useState } from "react";
import type { ItemRef } from "@/app/game/inventory";

// Arrastar e soltar itens do inventário (mouse, caneta ou dedo). Apertou num item e
// mexeu um pouco: começa a arrastar (o ícone segue o ponteiro). Soltou em cima de um
// espaço: a tela pede a troca ao servidor. Soltou numa área ("Vender" ou "Jogar fora"):
// a tela pede a venda ou o descarte. Soltou fora: nada muda. Sem mexer, é um clique.

// be45: áreas embaixo do inventário onde se solta um item (atributo `data-item-zone`).
export type ItemZone = "vender" | "jogar-fora";

// `over`: a área debaixo do ponteiro (a área de venda mostra quanto o item vale).
export type Dragging = { from: ItemRef; x: number; y: number; moved: boolean; over: ItemZone | null };

// Mexer menos que isto é só um clique.
const DRAG_START_PX = 5;

// O espaço (área e posição) debaixo do ponteiro, pelos atributos de cada espaço.
function slotAt(x: number, y: number): ItemRef | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-item-area]");
  if (!element) return null;
  return { area: element.dataset.itemArea as ItemRef["area"], index: Number(element.dataset.itemIndex) };
}

// A área de soltar debaixo do ponteiro, se houver.
function zoneAt(x: number, y: number): ItemZone | null {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-item-zone]");
  return (element?.dataset.itemZone as ItemZone | undefined) ?? null;
}

// `onTap`: apertou e soltou sem arrastar (no atalho, troca a arma da mão).
// `onZone`: soltou o item numa das áreas de baixo (vender ou jogar fora).
export function useItemDrag(
  onMove: (from: ItemRef, to: ItemRef) => void,
  onTap: (at: ItemRef) => void,
  onZone: (zone: ItemZone, from: ItemRef) => void,
) {
  const [dragging, setDragging] = useState<Dragging | null>(null);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!dragging || !start) return;
    const move = (event: PointerEvent) => {
      const moved = dragging.moved || Math.hypot(event.clientX - start.x, event.clientY - start.y) > DRAG_START_PX;
      setDragging({ ...dragging, x: event.clientX, y: event.clientY, moved, over: zoneAt(event.clientX, event.clientY) });
    };
    const drop = (event: PointerEvent) => {
      if (dragging.moved) {
        const to = slotAt(event.clientX, event.clientY);
        const zone = zoneAt(event.clientX, event.clientY);
        if (to) onMove(dragging.from, to);
        else if (zone) onZone(zone, dragging.from);
      } else {
        onTap(dragging.from);
      }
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
  }, [dragging, start, onMove, onTap, onZone]);

  return {
    dragging: dragging?.moved ? dragging : null,
    // Apertou o botão esquerdo num item: pode virar um arrasto.
    begin(from: ItemRef, event: React.PointerEvent) {
      if (event.button !== 0) return;
      event.preventDefault();
      setStart({ x: event.clientX, y: event.clientY });
      setDragging({ from, x: event.clientX, y: event.clientY, moved: false, over: null });
    },
  };
}
