"use client";

import { useEffect, useState } from "react";
import { inRoom } from "@/app/game/house-area";
import { selfPosition, type SelfMotion } from "@/app/lib/self-prediction";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";
import { BUILD_REACH, BUILDABLE_TYPES, inBuildArea, STRUCTURES, type BuildableType } from "@/app/types/structure";

// Modo construção (fase A): C liga e desliga, Esc sai, 1 a N escolhem a peça
// (sem trocar a arma enquanto o modo está ligado). O mouse aponta a célula.

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

export type Cell = { x: number; y: number };

const isTyping = (target: EventTarget | null) => target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

export function useBuildMode(enabled: boolean) {
  const [active, setActive] = useState(false);
  const [item, setItem] = useState<BuildableType>("muro");
  const [hover, setHover] = useState<Cell | null>(null);

  useEffect(() => {
    if (!enabled) return;
    // Fase de captura: chega antes do teclado do jogo, que trocaria a arma.
    function onKey(event: KeyboardEvent) {
      if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "c" && !event.repeat) setActive((on) => !on);
      else if (key === "escape") setActive(false);
      else if (/^[1-9]$/.test(key) && BUILDABLE_TYPES[Number(key) - 1]) {
        let consumed = false;
        setActive((on) => {
          if (on) setItem(BUILDABLE_TYPES[Number(key) - 1]);
          consumed = on;
          return on;
        });
        if (consumed) event.stopImmediatePropagation();
      }
    }
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [enabled]);

  return { active: active && enabled, item, setItem, hover, setHover };
}

// Célula do mapa sob o mouse. A câmera segue o próprio boneco (no centro).
export function cellUnderMouse(event: React.MouseEvent<HTMLElement>, view: PlayerView, motion?: SelfMotion): Cell {
  const box = event.currentTarget.getBoundingClientRect();
  const cell = box.width / VIEW_WIDTH;
  const self = motion?.ready ? selfPosition(motion, performance.now()) : { x: view.origin.x + CENTER_X, y: view.origin.y + CENTER_Y };
  return {
    x: Math.floor((event.clientX - box.left) / cell + self.x - CENTER_X),
    y: Math.floor((event.clientY - box.top) / cell + self.y - CENTER_Y),
  };
}

// Dá para construir aqui? Mesma conta do servidor; quem decide é ele.
export function canBuildAt(view: PlayerView, item: BuildableType, at: Cell, motion?: SelfMotion): boolean {
  const self = motion?.ready ? selfPosition(motion, performance.now()) : view.selfAt;
  const { base } = view;
  if (!self || !base) return false;
  // Do telhado não se constrói, e dentro da casa (o cômodo) ninguém constrói.
  if (view.selfFloor === 1) return false;
  if ((view.houses ?? []).some((house) => inRoom(house, at.x, at.y))) return false;
  // Cheat "construir sem limites": só conta o chão livre.
  const free = view.cheats?.includes("freeBuild") === true;
  if (!free && !inBuildArea(base, at.x, at.y, base.radius)) return false;
  if (!free && Math.hypot(at.x - self.x, at.y - self.y) > BUILD_REACH) return false;
  if (view.rows[at.y - view.origin.y]?.[at.x - view.origin.x] !== ".") return false;
  if ((view.structures ?? []).some((s) => view.origin.x + s.x === at.x && view.origin.y + s.y === at.y)) return false;
  return free || view.points >= STRUCTURES[item].cost;
}
