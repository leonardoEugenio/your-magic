"use client";

import { useEffect, useRef, useState } from "react";
import { DashEffect } from "@/app/components/cave/dash-effect";
import { HealthBar } from "@/app/components/cave/health-bar";
import { DASH_MS } from "@/app/lib/actor-pose";
import { lookDirection } from "@/app/lib/look-direction";
import type { SpriteState } from "@/app/types/cave";

// O corpo e a arma do boneco são desenhados no PixiJS junto do mapa
// (app/lib/actor-scene.ts). Aqui ficam o que é texto e interface: nome, barra
// de vida e o efeito do dash, na mesma caixa de uma célula que anda com ele.

// Fica `true` por `durationMs` sempre que `trigger` muda. Na primeira
// renderização fica desligado: o boneco que acabou de aparecer não está no dash.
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

const FACING_ANGLE = { right: 0, down: 90, left: 180, up: -90 };

// `lookAngle`: mira de quem desenha o próprio boneco (mais rápida que a do servidor).
type SpriteProps = { sprite: SpriteState; self?: boolean; lookAngle?: number };

export function PlayerSprite({ sprite, self = false, lookAngle }: SpriteProps) {
  const dashing = useFlash(sprite.dashes, DASH_MS);
  const bandColor = sprite.team === "vermelho" ? "#dc2626" : "#2563eb";

  return (
    <span
      className="sprite relative block h-full w-full"
      data-player={self ? "self" : "other"}
      data-facing={sprite.facing}
      data-look={lookDirection(sprite, lookAngle)}
      data-weapon={sprite.weapon ?? ""}
      data-weapon-type={sprite.weaponType ?? ""}
      data-team={sprite.team}
      data-punches={sprite.punches}
    >
      {/* key = nº de dashes: cada dash recomeça a animação */}
      {dashing && <DashEffect key={sprite.dashes} angle={sprite.dashAngle ?? FACING_ANGLE[sprite.facing]} bandColor={bandColor} />}
      {/* A cabeça do desenho passa meia célula do topo da caixa: o nome fica acima dela. */}
      <span
        className="pointer-events-none absolute bottom-full z-10 flex w-full flex-col items-center gap-px"
        style={{ marginBottom: "calc(var(--cell) * 0.72)" }}
      >
        <span className="whitespace-nowrap rounded bg-black/60 px-1 text-[10px] leading-tight text-white">{sprite.username}</span>
        {!sprite.dead && (
          <span className="block w-4/5">
            <HealthBar health={sprite.health} variant="sprite" />
          </span>
        )}
      </span>
    </span>
  );
}
