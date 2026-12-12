"use client";

import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import { CameraLayer, cellPlacement } from "@/app/components/cave/camera-layer";
import { useExplosionShake } from "@/app/components/cave/explosion-burst";
import { HelpBalloon } from "@/app/components/cave/help-balloon";
import { HelpHints } from "@/app/components/cave/help-hints";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { useCaveRenderer } from "@/app/hooks/use-cave-renderer";
import { useExplored } from "@/app/hooks/use-explored";
import { useTutorialArena } from "@/app/hooks/use-tutorial-arena";
import { heldRangeOf, heldScopeOf } from "@/app/lib/scope-view";
import { lines, type Scene, type Step } from "@/app/lib/tutorial/script";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type Position } from "@/app/types/cave";

// A janela do tutorial: um recorte do jogo em volta de quem assiste, desenhado pelo mesmo motor gráfico,
// com o mesmo balão dos convites do jogo em cima de quem está falando.

const WIDTH = 13;
const HEIGHT = 13;
const CENTER = { x: Math.floor(VIEW_WIDTH / 2), y: Math.floor(VIEW_HEIGHT / 2) };
// Com o convite do F na tela, o balão da explicação fica este tanto acima.
const HINT_ROOM = 2.2;
const FRAME_STYLE: CSSProperties = { width: `calc(var(--cell) * ${VIEW_WIDTH})`, height: `calc(var(--cell) * ${VIEW_HEIGHT})`, left: `calc(var(--cell) * ${(WIDTH - VIEW_WIDTH) / 2})`, top: `calc(var(--cell) * ${(HEIGHT - VIEW_HEIGHT) / 2})` };

export function TutorialArena({ scene, step }: { scene: Scene; step: Step }) {
  const { frame: current, selfMotion, drawStart } = useTutorialArena(scene, step);
  const { view, anchor, aiming, lookAngle } = current;
  const explored = useExplored(view);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const cameraLayer = useRef<HTMLDivElement>(null);
  const scope = heldScopeOf(view);
  const aim = aiming && scope ? { scope, range: heldRangeOf(view) } : undefined;
  useCaveRenderer({ host, frame, cameraLayer, view, explored, shadow: true, username: view.self.username, selfMotion, lookAngle, scope: aim, drawStart });
  const shaking = useExplosionShake(view.explosions ?? [], CENTER);
  // O cartão do menu entra crescendo: mede a tela de novo depois que ele assenta.
  useEffect(() => {
    const timer = window.setTimeout(() => window.dispatchEvent(new Event("resize")), 500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div data-tutorial-stage className="w-full border-2 border-[#3b2a4f] bg-[#0b0710]" style={{ containerType: "inline-size" }}>
      <div className="relative overflow-hidden" style={{ "--cell": `calc(100cqw / ${WIDTH})`, height: `calc(var(--cell) * ${HEIGHT})` } as CSSProperties}>
        <div ref={host} aria-hidden="true" className={`absolute inset-0 overflow-hidden ${shaking ? "screen-shake" : ""}`} />
        <div ref={frame} className="pointer-events-none absolute" style={FRAME_STYLE}>
          <Mapped layer={cameraLayer} view={view} step={step} anchor={anchor} />
        </div>
      </div>
    </div>
  );
}

// O que anda com a câmera (outros bonecos, tiros, balões) e o próprio boneco no meio.
function Mapped({ layer, view, step, anchor }: { layer: RefObject<HTMLDivElement | null>; view: PlayerView; step: Step; anchor: Position }) {
  const balloon = { x: anchor.x, y: anchor.y - (step.lift ?? (step.hints ? HINT_ROOM : 0.4)) };
  return (
    <>
      <CameraLayer layerRef={layer} view={view} username={view.self.username} breaking={[]}>
        {step.hints && <HelpHints view={view} />}
        <HelpBalloon hud="tutorial" tone="action" size="small" text={lines(step.say)} at={balloon} />
      </CameraLayer>
      <div data-self-slot className="absolute" style={cellPlacement(CENTER.x, CENTER.y)}>
        <PlayerSprite sprite={view.self} self />
      </div>
    </>
  );
}
