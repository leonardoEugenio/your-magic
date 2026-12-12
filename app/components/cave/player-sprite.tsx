"use client";

import { HealthBar } from "@/app/components/cave/health-bar";
import { DamageNumbers, HealNumbers } from "@/app/components/cave/damage-numbers";
import { lookDirection } from "@/app/lib/look-direction";
import type { SpriteState } from "@/app/types/cave";

// O corpo e a arma do boneco são desenhados no PixiJS junto do mapa
// (app/lib/actor-scene.ts). Aqui ficam o que é texto e interface: nome, barra
// de vida, na mesma caixa de uma célula que anda com ele.

// `lookAngle`: mira de quem desenha o próprio boneco (mais rápida que a do servidor).
// `lift`: quanto o boneco sobe na tela, em células (no alto da torre de vigia).
type SpriteProps = { sprite: SpriteState; self?: boolean; lookAngle?: number; lift?: number };

export function PlayerSprite({ sprite, self = false, lookAngle, lift = 0 }: SpriteProps) {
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
      {/* A cabeça do desenho passa meia célula do topo da caixa: o nome fica acima dela. */}
      <span
        className="pointer-events-none absolute bottom-full z-10 flex w-full flex-col items-center gap-px"
        style={{ marginBottom: "calc(var(--cell) * 0.72)" }}
      >
        {/* O dano que os outros levaram salta em cima do nome (be47: começou no espantalho de teste). */}
        {!self && <DamageNumbers health={sprite.health} />}
        {/* be61: quanto foi curado, em verde (vale também para o próprio boneco). */}
        <HealNumbers health={sprite.health} heals={sprite.heals} />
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
