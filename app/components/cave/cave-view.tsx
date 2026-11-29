"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { IndustrialStatus } from "@/app/components/cave/ammo-status";
import { CameraLayer, cellPlacement } from "@/app/components/cave/camera-layer";
import { BaseRing, BuildBar, BuildGhost } from "@/app/components/cave/build-overlay";
import { CaveGrid } from "@/app/components/cave/cave-grid";
import { PerfStats } from "@/app/components/cave/perf-stats";
import { useExplosionShake } from "@/app/components/cave/explosion-burst";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { canBuildAt, cellUnderMouse, useBuildMode } from "@/app/hooks/use-build-mode";
import { useCaveMotion } from "@/app/hooks/use-cave-motion";
import { useCaveRenderer } from "@/app/hooks/use-cave-renderer";
import { useExplored } from "@/app/hooks/use-explored";
import { HOLD_REPEAT_MS } from "@/app/hooks/use-move-keys";
import type { SelfMotion } from "@/app/lib/self-prediction";
import type { ClientMessage } from "@/app/lib/room-messages";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type SpriteState } from "@/app/types/cave";

export { cellPlacement };

type CaveViewProps = {
  view: PlayerView;
  username: string;
  aimAngle?: number;
  onAim?: (angle: number) => void;
  onAttack?: (angle: number) => void;
  // Sombra da visão ligada (padrão) ou desligada pelo jogador (be13).
  shadow?: boolean;
  // Previsão do próprio boneco (movimento livre): a câmera segue ela.
  selfMotion?: SelfMotion;
  // Mensagens ao servidor (construir e desmontar, no modo construção).
  onSend?: (message: ClientMessage) => void;
};

export const CENTER_X = Math.floor(VIEW_WIDTH / 2);
export const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

const NO_EXPLOSIONS: NonNullable<PlayerView["explosions"]> = [];
const SELF_CELL = { x: CENTER_X, y: CENTER_Y };

const FRAME_STYLE = {
  width: `min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT})`,
  aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}`,
  "--cell": `calc(min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT}) / ${VIEW_WIDTH})`,
} as CSSProperties;

// Ângulo do centro da janela até o ponteiro; perto demais do centro não conta.
function angleFromCenter(event: React.MouseEvent<HTMLElement>): number | null {
  const bounds = event.currentTarget.getBoundingClientRect();
  const dx = event.clientX - (bounds.left + bounds.width / 2);
  const dy = event.clientY - (bounds.top + bounds.height / 2);
  if (dx * dx + dy * dy < 16) return null;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

// Caverna (be15): terreno e sombra desenhados pelo PixiJS num canvas atrás de
// tudo (cobrindo a tela, por trás dos HUDs). Por cima: a grade da janela sem
// desenho, a camada da câmera, o próprio boneco no centro e a mira.
export function CaveView({ view, username, aimAngle = view.aimAngle ?? 0, onAim = () => {}, onAttack = () => {}, shadow = true, selfMotion, onSend = () => {} }: CaveViewProps) {
  const { breaking } = useCaveMotion(view);
  const explored = useExplored(view);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const cameraLayer = useRef<HTMLDivElement>(null);
  useCaveRenderer({ host, frame, cameraLayer, view, explored, shadow, username, selfMotion });
  // C4 explodiu perto (be16): o canvas e o quadro tremem juntos.
  const shaking = useExplosionShake(view.explosions ?? NO_EXPLOSIONS, SELF_CELL);
  const shake = shaking ? "screen-shake" : "";
  // Modo construção (fase A): o clique constrói em vez de atacar.
  const building = useBuildMode(true);
  const attackHandlers = useHeldMouseAttack(aimAngle, onAim, onAttack);

  return (
    <>
      <IndustrialStatus industrial={view.industrial ?? 0} />
      <div ref={host} data-cave-host aria-hidden="true" className={`pointer-events-none fixed inset-0 overflow-hidden ${shake}`} />
      <PerfStats />
      <div
        ref={frame}
        data-cave-frame
        data-cave-world
        {...{ "data-aim-angle": aimAngle, "data-shadow": shadow ? "on" : "off", "data-shake": shaking ? "true" : undefined }}
        onMouseMove={(event) => {
          if (building.active) building.setHover(cellUnderMouse(event, view, selfMotion));
          if (event.movementX === 0 && event.movementY === 0) return;
          const angle = angleFromCenter(event);
          if (angle !== null) onAim(angle);
        }}
        onContextMenu={(event) => {
          if (!building.active) return;
          event.preventDefault();
          onSend({ type: "dismantle", ...cellUnderMouse(event, view, selfMotion) });
        }}
        onMouseDown={(event) => {
          if (!building.active) attackHandlers.onMouseDown(event);
        }}
        onClick={(event) => {
          if (building.active) return onSend({ type: "build", item: building.item, ...cellUnderMouse(event, view, selfMotion) });
          attackHandlers.onClick(event);
        }}
        className={`absolute inset-0 m-auto ${shake}`}
        style={FRAME_STYLE}
      >
        <CaveGrid view={view} explored={explored} breaking={breaking} />
        <CameraLayer layerRef={cameraLayer} view={view} username={username} breaking={breaking}>
          {building.active && view.base && <BaseRing {...view.base} />}
          {building.active && building.hover && <BuildGhost {...building.hover} valid={canBuildAt(view, building.item, building.hover, selfMotion)} />}
        </CameraLayer>
        <SelfSprite sprite={view.self} lookAngle={aimAngle} onRoof={view.selfFloor === 1} />
        <AimReticle angle={aimAngle} />
      </div>
      {building.active && <BuildBar item={building.item} points={view.points} onPick={building.setItem} />}
    </>
  );
}

// Segurar o botão do mouse ataca sem parar (be17): ataca ao apertar e repete
// no mesmo ritmo do Espaço segurado, sempre com a mira atual; quem decide se
// o golpe ou o tiro sai é o servidor. Soltar o botão ou sair da janela para.
function useHeldMouseAttack(aimAngle: number, onAim: (angle: number) => void, onAttack: (angle: number) => void) {
  const latest = useRef({ aimAngle, onAim, onAttack });
  useLayoutEffect(() => {
    latest.current = { aimAngle, onAim, onAttack };
  });
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pressed = useRef(false);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  useEffect(() => {
    window.addEventListener("mouseup", stop);
    window.addEventListener("blur", stop);
    return () => {
      stop();
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);

  // Aperta: ataca e começa a repetir. O click que fecha o mousedown não
  // ataca de novo; um click sem mousedown (teclado, teste) ataca uma vez.
  return {
    onMouseDown(event: React.MouseEvent<HTMLElement>) {
      if (event.button !== 0) return;
      const angle = angleFromCenter(event) ?? latest.current.aimAngle;
      stop();
      pressed.current = true;
      latest.current.onAim(angle);
      latest.current.onAttack(angle);
      timer.current = setInterval(() => latest.current.onAttack(latest.current.aimAngle), HOLD_REPEAT_MS);
    },
    onClick(event: React.MouseEvent<HTMLElement>) {
      if (pressed.current) {
        pressed.current = false;
        return;
      }
      const angle = angleFromCenter(event) ?? latest.current.aimAngle;
      latest.current.onAim(angle);
      latest.current.onAttack(angle);
    },
  };
}

// O próprio boneco fica preso ao centro da tela; quem anda é a câmera.
function SelfSprite({ sprite, lookAngle, onRoof }: { sprite: SpriteState; lookAngle: number; onRoof: boolean }) {
  return (
    <div data-self-slot data-floor={onRoof ? 1 : 0} className={`pointer-events-none absolute ${onRoof ? "on-roof" : ""}`} style={cellPlacement(CENTER_X, CENTER_Y)}>
      <PlayerSprite sprite={sprite} self lookAngle={lookAngle} />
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
