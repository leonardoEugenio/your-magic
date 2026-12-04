"use client";

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { CameraLayer, cellPlacement } from "@/app/components/cave/camera-layer";
import { towerLiftCells } from "@/app/lib/tower-lift";
import { BaseRing, BuildBar, BuildGhosts } from "@/app/components/cave/build-overlay";
import { DropFlagHint, HelpHints } from "@/app/components/cave/help-hints";
import { BuildWheel } from "@/app/components/cave/build-wheel";
import { CaveGrid } from "@/app/components/cave/cave-grid";
import { useExplosionShake } from "@/app/components/cave/explosion-burst";
import { useChargeSound, useMatchSounds } from "@/app/hooks/use-ui-sounds";
import { usePlayerSounds } from "@/app/hooks/use-hurt-sound";
import { useMinerHum } from "@/app/hooks/use-miner-hum";
import { useHitFeel } from "@/app/hooks/use-hit-feel";
import { shakeClass, useHurtFlash } from "@/app/hooks/use-hurt-flash";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { buildCells, canBuildAt, cellUnderMouse, type BuildMode } from "@/app/hooks/use-build-mode";
import { useCaveMotion } from "@/app/hooks/use-cave-motion";
import { useScope } from "@/app/hooks/use-scope";
import { usePointerAim } from "@/app/hooks/use-pointer-aim";
import { useBowDraw } from "@/app/hooks/use-bow-draw";
import { useCaveRenderer } from "@/app/hooks/use-cave-renderer";
import { useExplored } from "@/app/hooks/use-explored";
import { HOLD_REPEAT_MS } from "@/app/hooks/use-move-keys";
import type { SelfMotion } from "@/app/lib/self-prediction";
import type { ClientMessage } from "@/app/lib/room-messages";
import { VIEW_CELL_CSS } from "@/app/lib/view-box";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type SpriteState } from "@/app/types/cave";

export { cellPlacement };

type CaveViewProps = {
  view: PlayerView;

  username: string;
  aimAngle?: number;
  onAim?: (angle: number) => void;
  onAttack?: (angle: number, special?: boolean) => void;
  // Sombra da visão ligada (padrão) ou desligada pelo jogador (be13).
  shadow?: boolean;
  // Previsão do próprio boneco (movimento livre): a câmera segue ela.
  selfMotion?: SelfMotion;
  // Mensagens ao servidor (construir e desmontar, no modo construção).
  onSend?: (message: ClientMessage) => void;
  // Os modos do mouse. Mirar: botão direito com luneta na mão (sniper, pistola, binóculo); o arco puxa a corda
  // pelo onDraw e anda a 1/3 puxando. Construir: o modo construção, ligado com C ou pela compra do armazém na
  // loja, por isso ele vive na página.
  modes: { aiming: { scoping: boolean; onScope: (on: boolean) => void; onDraw: (on: boolean) => void }; building: BuildMode };
};

export const CENTER_X = Math.floor(VIEW_WIDTH / 2);
export const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

const NO_EXPLOSIONS: NonNullable<PlayerView["explosions"]> = [];
const SELF_CELL = { x: CENTER_X, y: CENTER_Y };

// O quadro lógico (VIEW_WIDTH × VIEW_HEIGHT células) no centro da tela, com a célula do tamanho
// que a tela inteira pede (view-box.ts): 40 células de largura na tela toda.
const FRAME_STYLE = {
  width: `calc(var(--cell) * ${VIEW_WIDTH})`,
  height: `calc(var(--cell) * ${VIEW_HEIGHT})`,
  "--cell": VIEW_CELL_CSS,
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
export function CaveView({ view, username, aimAngle = view.aimAngle ?? 0, onAim = () => {}, onAttack = () => {}, shadow = true, selfMotion, onSend = () => {}, modes }: CaveViewProps) {
  const { aiming: { scoping, onScope, onDraw }, building } = modes;
  const { breaking } = useCaveMotion(view);
  const explored = useExplored(view);
  const host = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const cameraLayer = useRef<HTMLDivElement>(null);
  const scope = useScope(view, scoping, onScope);
  const bow = useBowDraw(view, aimAngle, onDraw, onAttack);
  useCaveRenderer({ host, frame, cameraLayer, view, explored, shadow: shadow && !view.reveal, username, selfMotion, lookAngle: aimAngle, scope: scope.aim, drawStart: bow.drawStart });
  // C4 explodiu perto (be16): o canvas e o quadro tremem juntos.
  const shaking = useExplosionShake(view.explosions ?? NO_EXPLOSIONS, SELF_CELL);
  usePlayerSounds(view.hitsLanded, view.self.health, view.selectedSlot);
  // Começo e fim da partida, e C4 plantado à vista.
  useMatchSounds(view.match?.winner, view.team);
  useChargeSound(view);
  // be34: zumbido da mineradora ligada, em loop enquanto a view o trouxer.
  useMinerHum(view.minerHum);
  // be22: levou dano → a tela treme e os cantos ficam vermelhos.
  const hurt = useHurtFlash(view.self.health);
  // Acertou alguém: pausa curtinha e tremida leve (se a tela já treme por dano ou explosão, vale essa).
  const hitShake = useHitFeel(view.hitsLanded);
  const shake = shakeClass(hurt, shaking) || hitShake;
  // Modo construção (fase A): o clique constrói em vez de atacar.
  const attackHandlers = useHeldMouseAttack(aimAngle, onAim, onAttack, scope.start, bow.begin);
  usePointerAim({ frame, building, view, selfMotion, onAim });

  // Clique no modo construção. O armazém só é colocado numa célula válida (o ghost verde) e o modo
  // acaba ao colocar: assim um clique errado não gasta a compra.
  function clickBuild(event: React.MouseEvent<HTMLElement>) {
    const cell = cellUnderMouse(event, view, selfMotion, frame.current);
    if (building.item === "armazem") {
      if (!canBuildAt(view, "armazem", cell, selfMotion)) return;
      onSend({ type: "build", item: "armazem", ...cell });
      building.stop();
      return;
    }
    onSend({ type: "build", item: building.item, ...cell, ...(building.item === "torre" && { direction: building.direction }) });
  }

  // Os convites da tecla F, em balões presos ao mapa (be44).
  const mapHints = <HelpHints view={view} />;
  return (
    <>
      <div ref={host} data-cave-host aria-hidden="true" className={`pointer-events-none fixed inset-0 overflow-hidden ${shake}`} />
      {hurt.active && <div key={hurt.count} data-hurt aria-hidden="true" className="hurt-vignette pointer-events-none fixed inset-0 z-10" />}
      {/* O mouse vale na tela inteira (mirar, atacar, construir), mesmo longe do quadro: o centro
          desta camada é o centro do quadro, então o ângulo da mira sai igual de qualquer lugar. */}
      <div
        data-cave-pointer
        onContextMenu={(event) => {
          event.preventDefault();
          if (!building.active) return;
          onSend({ type: "dismantle", ...cellUnderMouse(event, view, selfMotion, frame.current) });
        }}
        onMouseDown={(event) => {
          // Sem seleção de texto, arrasto nem rolagem do botão do meio: eles engolem o teclado.
          event.preventDefault();
          if (!building.active) attackHandlers.onMouseDown(event);
        }}
        onClick={(event) => {
          if (building.active) return clickBuild(event);
          attackHandlers.onClick(event);
        }}
        className="fixed inset-0"
      >
      <div
        ref={frame}
        data-cave-frame
        data-cave-world
        {...{ "data-aim-angle": aimAngle, "data-shadow": shadow ? "on" : "off", "data-shake": shaking || hurt.active ? "true" : undefined }}
        className={`pointer-events-none absolute inset-0 m-auto ${shake}`}
        style={FRAME_STYLE}
      >
        <CaveGrid view={view} explored={explored} breaking={breaking} />
        <CameraLayer layerRef={cameraLayer} view={view} username={username} breaking={breaking}>
          {building.active && view.base && <BaseRing {...view.base} />}
          {mapHints}
          {building.active && building.hover && <BuildGhosts cells={buildCells(building.item, building.hover, building.direction)} valid={canBuildAt(view, building.item, building.hover, selfMotion, building.direction)} />}
        </CameraLayer>
        <DropFlagHint carrying={view.self.carryingFlag !== undefined} at={{ x: CENTER_X, y: CENTER_Y }} />
        <SelfSprite sprite={view.self} lookAngle={aimAngle} lift={view.selfAt ? towerLiftCells(view, view.selfFloor ?? 0, view.selfAt.x, view.selfAt.y) : 0} />
      </div>
      </div>
      {building.active && !building.wheelOpen && <BuildBar item={building.item} team={view.team} warehouse={view.warehouse} points={view.points} />}
      {building.wheelOpen && <BuildWheel team={view.team} item={building.item} warehouse={view.warehouse} onPick={building.pick} onLeave={() => building.closeWheel(true)} onDismiss={() => building.closeWheel(false)} />}
    </>
  );
}

// Segurar o botão do mouse ataca sem parar (be17): ataca ao apertar e repete
// no mesmo ritmo do Espaço segurado, sempre com a mira atual; quem decide se
// o golpe ou o tiro sai é o servidor. Soltar o botão ou sair da janela para.
// `startScope`: o botão direito começa a mirar (devolve false se a arma não tem luneta).
// `startDraw`: o botão esquerdo começa a puxar o arco (devolve false sem arco na mão).
function useHeldMouseAttack(aimAngle: number, onAim: (angle: number) => void, onAttack: (angle: number, special?: boolean) => void, startScope: () => boolean, startDraw: () => boolean) {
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
      // Botão direito: o golpe especial da arma (dash da Espada), uma vez por clique.
      if (event.button === 2) {
        if (startScope()) return;
        const special = angleFromCenter(event) ?? latest.current.aimAngle;
        latest.current.onAim(special);
        latest.current.onAttack(special, true);
        return;
      }
      if (event.button !== 0) return;
      const angle = angleFromCenter(event) ?? latest.current.aimAngle;
      stop();
      pressed.current = true;
      latest.current.onAim(angle);
      // Arco: segurar puxa a corda; a flecha sai ao soltar (use-bow-draw.ts).
      if (startDraw()) return;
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
function SelfSprite({ sprite, lookAngle, lift }: { sprite: SpriteState; lookAngle: number; lift: number }) {
  return (
    <div data-self-slot className="pointer-events-none absolute" style={cellPlacement(CENTER_X, CENTER_Y)}>
      <PlayerSprite sprite={sprite} self lookAngle={lookAngle} lift={lift} />
    </div>
  );
}
