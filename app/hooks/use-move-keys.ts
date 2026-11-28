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

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
}

// Teclado (WASD e setas) vira intenção de movimento. Segurar a tecla repete o
// passo, e o servidor é quem aplica o intervalo mínimo entre passos.
export function useMoveKeys(enabled: boolean, onMove: (direction: Direction) => void) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = DIRECTION_BY_KEY[event.key.toLowerCase()];
      if (!direction) return;
      event.preventDefault();
      onMove(direction);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, onMove]);
}
