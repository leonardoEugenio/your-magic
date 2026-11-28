"use client";

import { useEffect } from "react";
import type { Direction } from "@/app/types/cave";

const DIRECTION_BY_KEY: Record<string, Direction> = {
  w: "up",
  arrowup: "up",
  a: "left",
  arrowleft: "left",
  s: "down",
  arrowdown: "down",
  d: "right",
  arrowright: "right",
};

export type CaveControls = {
  onMove: (direction: Direction) => void;
  onAttack: () => void;
  onSelectSlot: (slot: number) => void;
  onCycleSlot: (delta: 1 | -1) => void;
};

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

// Teclado e mouse viram intenções: WASD/setas andam, Espaço bate, 1 a 9
// escolhem o espaço da barra e a rodinha passa para o próximo (baixo) ou o
// anterior (cima). Segurar a tecla repete a ação, e o servidor é quem aplica
// os intervalos mínimos.
export function useMoveKeys(enabled: boolean, controls: CaveControls) {
  const { onMove, onAttack, onSelectSlot, onCycleSlot } = controls;

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;

      const direction = DIRECTION_BY_KEY[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        return onMove(direction);
      }

      // preventDefault no Espaço evita rolar a página.
      if (event.key === " ") {
        event.preventDefault();
        return onAttack();
      }

      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        onSelectSlot(Number(event.key) - 1);
      }
    }

    // Listener não passivo: só assim o preventDefault impede a página de rolar.
    function handleWheel(event: WheelEvent) {
      if (event.deltaY === 0) return;
      event.preventDefault();
      onCycleSlot(event.deltaY > 0 ? 1 : -1);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", handleWheel);
    };
  }, [enabled, onMove, onAttack, onSelectSlot, onCycleSlot]);
}
