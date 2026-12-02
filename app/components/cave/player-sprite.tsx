"use client";

import { useEffect, useRef, useState } from "react";
import { DashEffect, RAIO_MS } from "@/app/components/cave/dash-effect";
import { HealthBar } from "@/app/components/cave/health-bar";
import { DamageNumbers } from "@/app/components/cave/damage-numbers";
import { lookDirection } from "@/app/lib/look-direction";
import type { Position, SpriteState } from "@/app/types/cave";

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
// `at`: posição do boneco no mapa: o raio do dash vai dela até onde o dash começou.
// `lift`: quanto o boneco sobe na tela, em células (no alto da torre de vigia).
type SpriteProps = { sprite: SpriteState; self?: boolean; lookAngle?: number; at?: Position; lift?: number };

// Comprimento do raio em células: do começo do dash até o boneco (sem os dados, 1).
function dashLength(sprite: SpriteState, at?: Position): number {
  if (!at || !sprite.dashFrom) return 1;
  return Math.hypot(at.x - sprite.dashFrom.x, at.y - sprite.dashFrom.y);
}

export function PlayerSprite({ sprite, self = false, lookAngle, at, lift = 0 }: SpriteProps) {
  const dashing = useFlash(sprite.dashes, RAIO_MS);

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
      data-armor={sprite.armor ?? ""}
      style={lift ? { top: `calc(var(--cell) * ${-lift})` } : undefined}
    >
      {/* key = nº de dashes: cada dash recomeça a animação */}
      {dashing && <DashEffect key={sprite.dashes} angle={sprite.dashAngle ?? FACING_ANGLE[sprite.facing]} length={dashLength(sprite, at)} />}
      {/* A cabeça do desenho passa meia célula do topo da caixa: o nome fica acima dela. */}
      <span
        className="pointer-events-none absolute bottom-full z-10 flex w-full flex-col items-center gap-px"
        style={{ marginBottom: "calc(var(--cell) * 0.72)" }}
      >
        {/* be47: o espantalho de teste mostra o dano que levou, em cima do nome. */}
        {sprite.dummy && <DamageNumbers health={sprite.health} />}
        <span className="whitespace-nowrap rounded bg-black/60 px-1 text-[10px] leading-tight text-white">{sprite.username}</span>
        {!sprite.dead && (
          <span className="block w-4/5">
            <HealthBar health={sprite.health} max={sprite.maxHealth} variant="sprite" />
          </span>
        )}
      </span>
    </span>
  );
}
