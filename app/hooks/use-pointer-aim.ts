"use client";

import { useEffect, useRef, type RefObject } from "react";
import { cellUnderMouse, type BuildMode } from "@/app/hooks/use-build-mode";
import type { SelfMotion } from "@/app/lib/self-prediction";
import type { PlayerView } from "@/app/types/cave";

// A mira segue o mouse em QUALQUER lugar da janela (também sobre as barras de cima e de
// baixo e nas faixas pretas de uma tela que não é 16:9), não só dentro do quadro do jogo:
// senão, com a sniper, passar o mouse para longe do centro travava a mira. O ângulo sai do
// centro do quadro (que é o centro da tela) até o ponteiro. No modo construção, a mesma
// escuta marca a célula sob o mouse.
type Options = { frame: RefObject<HTMLElement | null>; building: BuildMode; view: PlayerView; selfMotion?: SelfMotion; onAim: (angle: number) => void };

// Ângulo do centro do quadro até o ponteiro; perto demais do centro não conta.
export function angleToPointer(clientX: number, clientY: number, box: DOMRect): number | null {
  const dx = clientX - (box.left + box.width / 2);
  const dy = clientY - (box.top + box.height / 2);
  if (dx * dx + dy * dy < 16) return null;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

export function usePointerAim(options: Options) {
  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });
  useEffect(() => {
    const move = (event: MouseEvent) => {
      const { frame, building, view, selfMotion, onAim } = latest.current;
      const box = frame.current?.getBoundingClientRect();
      if (!box) return;
      if (building.active) building.setHover(cellUnderMouse(event, view, selfMotion, frame.current));
      if (event.movementX === 0 && event.movementY === 0) return;
      const angle = angleToPointer(event.clientX, event.clientY, box);
      if (angle !== null) onAim(angle);
    };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);
}
