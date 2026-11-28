"use client";

import { useEffect, useRef, useState } from "react";
import type { Direction, SpriteState } from "@/app/types/cave";

type Pose = "parado" | "andando" | "batendo";

const WALK_MS = 200;
const PUNCH_MS = 150;

// Fica `true` por `durationMs` sempre que `trigger` muda (menos na primeira
// renderização: o boneco que acabou de aparecer não está andando nem batendo).
function useFlash(trigger: number, durationMs: number): boolean {
  const [active, setActive] = useState(false);
  const previous = useRef(trigger);

  useEffect(() => {
    if (previous.current === trigger) return;
    previous.current = trigger;
    setActive(true);
    const timer = setTimeout(() => setActive(false), durationMs);
    return () => clearTimeout(timer);
  }, [trigger, durationMs]);

  return active;
}

// Olhos (x, y) por direção, dentro da cabeça/corpo de 12 × 12 (de 4,4 a 16,16).
const EYES: Record<Direction, [number, number][]> = {
  up: [
    [7, 8],
    [13, 8],
  ],
  down: [
    [7, 12],
    [13, 12],
  ],
  left: [
    [6, 10],
    [9, 10],
  ],
  right: [
    [11, 10],
    [14, 10],
  ],
};

// Quanto o braço estica na direção do golpe.
const REACH: Record<Direction, [number, number]> = {
  up: [0, -5],
  down: [0, 5],
  left: [-5, 0],
  right: [5, 0],
};

type SpriteProps = { sprite: SpriteState; self?: boolean };

export function PlayerSprite({ sprite, self = false }: SpriteProps) {
  const walking = useFlash(sprite.steps, WALK_MS);
  const punching = useFlash(sprite.punches, PUNCH_MS);
  let pose: Pose = "parado";
  if (punching) pose = "batendo";
  else if (walking) pose = "andando";

  // As pernas trocam de posição a cada passo (paridade de `steps`).
  const legsSwapped = sprite.steps % 2 === 1;
  // A mão que segura a arma é a do lado para onde olha; olhando para cima ou
  // para baixo, é a da direita.
  const handX = sprite.facing === "left" ? 2.5 : 17.5;
  const [reachX, reachY] = punching ? REACH[sprite.facing] : [0, 0];
  const bandColor = sprite.team === "vermelho" ? "#dc2626" : "#2563eb";

  return (
    <span
      className="relative flex h-full w-full items-center justify-center"
      data-player={self ? "self" : "other"}
      data-facing={sprite.facing}
      data-pose={pose}
      data-weapon={sprite.weapon ?? ""}
      data-team={sprite.team}
    >
      <span className="pointer-events-none absolute bottom-full z-10 whitespace-nowrap rounded bg-black/60 px-1 text-[10px] leading-tight text-white">
        {sprite.username}
      </span>
      <svg
        viewBox="0 0 20 20"
        className="h-full w-full overflow-visible"
        role="img"
        aria-label={self ? "Você" : sprite.username}
      >
        {/* pernas: uma desce enquanto a outra sobe */}
        <rect data-part="leg" x={5} y={legsSwapped ? 17 : 15} width={4} height={3} fill="#1f2937" />
        <rect data-part="leg" x={11} y={legsSwapped ? 15 : 17} width={4} height={3} fill="#1f2937" />
        {/* corpo */}
        <rect data-part="body" x={4} y={4} width={12} height={12} fill="#fde68a" stroke="#111827" strokeWidth={1} />
        {/* faixa do time */}
        <rect data-part="band" x={4} y={4} width={12} height={3} fill={bandColor} />
        {/* rosto */}
        {EYES[sprite.facing].map(([x, y]) => (
          <circle key={`${x}-${y}`} data-part="eye" cx={x} cy={y} r={1} fill="#111827" />
        ))}
        {/* braço livre (o outro lado do que segura a arma) */}
        <rect data-part="arm" x={sprite.facing === "left" ? 16 : 1} y={9} width={3} height={4} fill="#fcd34d" />
        {/* braço que segura a arma: estica ao bater */}
        <rect data-part="arm-weapon" x={handX - 1.5 + reachX} y={9 + reachY} width={3} height={4} fill="#f59e0b" />
        {sprite.weapon === "soco" && (
          <circle
            data-part="fist"
            cx={handX + reachX}
            cy={13 + reachY}
            r={2.2}
            fill="#f59e0b"
            stroke="#111827"
            strokeWidth={0.6}
          />
        )}
      </svg>
    </span>
  );
}
