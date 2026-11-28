"use client";

import type { CSSProperties } from "react";
import { CaveWorld, CENTER_X, CENTER_Y, cellPlacement } from "@/app/components/cave/cave-world";
import { useExplosionShake } from "@/app/components/cave/explosion-burst";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { useCaveMotion } from "@/app/hooks/use-cave-motion";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

type CaveViewProps = {
  view: PlayerView;
  username: string;
  aimAngle?: number;
  onAim?: (angle: number) => void;
  onAttack?: (angle: number) => void;
  // Sombra da visão ligada (padrão) ou desligada pelo jogador (be13).
  shadow?: boolean;
};

const NO_EXPLOSIONS: NonNullable<PlayerView["explosions"]> = [];
const SELF_CELL = { x: CENTER_X, y: CENTER_Y };

// Ângulo do centro da janela até o ponteiro; perto demais do centro não conta.
function angleFromCenter(event: React.MouseEvent<HTMLElement>): number | null {
  const bounds = event.currentTarget.getBoundingClientRect();
  const dx = event.clientX - (bounds.left + bounds.width / 2);
  const dy = event.clientY - (bounds.top + bounds.height / 2);
  if (dx * dx + dy * dy < 16) return null;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

export function CaveView({ view, username, aimAngle = view.aimAngle ?? 0, onAim = () => {}, onAttack = () => {}, shadow = true }: CaveViewProps) {
  const { breaking, slide } = useCaveMotion(view);
  const shaking = useExplosionShake(view.explosions ?? NO_EXPLOSIONS, SELF_CELL);

  return (
    // A janela 21 × 15 cabe inteira na área do jogo, centralizada e com
    // células quadradas (--cell). O desenho transborda dela até as bordas da
    // tela; quem corta é a própria tela (overflow da página).
    <div
      data-cave-frame
      data-aim-angle={aimAngle}
      data-shake={shaking ? "true" : undefined}
      onMouseMove={(event) => {
        if (event.movementX === 0 && event.movementY === 0) return;
        const angle = angleFromCenter(event);
        if (angle !== null) onAim(angle);
      }}
      onClick={(event) => {
        const angle = angleFromCenter(event) ?? aimAngle;
        onAim(angle);
        onAttack(angle);
      }}
      className={`absolute inset-0 m-auto ${shaking ? "screen-shake" : ""}`}
      style={
        {
          width: `min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT})`,
          aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}`,
          "--cell": `calc(min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT}) / ${VIEW_WIDTH})`,
        } as CSSProperties
      }
    >
      {/* O mundo: a câmera desliza por dentro; o boneco, a mira e a luz ficam presos à tela. */}
      <div data-cave-world className="relative h-full w-full">
        <CaveWorld view={view} username={username} breaking={breaking} slide={slide} shadow={shadow} />
        <div data-self-slot className="pointer-events-none absolute" style={cellPlacement(CENTER_X, CENTER_Y)}>
          <PlayerSprite sprite={view.self} self />
        </div>
        <AimReticle angle={aimAngle} />
      </div>
    </div>
  );
}

// A mira muda a cada movimento do mouse: fica separada para não redesenhar a caverna.
function AimReticle({ angle }: { angle: number }) {
  return (
    <svg
      data-aim-reticle
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-20 overflow-visible"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      style={{ width: "100%", height: "100%" }}
    >
      <circle cx={CENTER_X + 0.5} cy={CENTER_Y + 0.5} r={1.12} fill="none" stroke="#42b9ff" strokeWidth={0.13} strokeDasharray="0.65 0.2" />
      <g transform={`translate(${CENTER_X + 0.5} ${CENTER_Y + 0.5}) rotate(${angle})`}>
        <line x1="0.45" y1="0" x2="1.45" y2="0" stroke="#42b9ff" strokeWidth={0.16} strokeLinecap="round" />
      </g>
    </svg>
  );
}
