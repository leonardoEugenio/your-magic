"use client";

import { useEffect, type CSSProperties, type ReactNode, type RefObject } from "react";
import { CodeCard } from "@/app/components/menu/code-card";
import { CreateRoomCard } from "@/app/components/menu/create-room-card";
import { GameManual } from "@/app/components/menu/game-manual";
import { GameTitle } from "@/app/components/menu/menu-panel";
import { NAME_PATTERN, NameCard } from "@/app/components/menu/name-card";
import { RoomList } from "@/app/components/menu/room-list";
import { SceneHero, ScenePiece, Torch } from "@/app/components/menu/scene-parts";
import type { CaptureGoal, RoomSummary } from "@/app/game/lobby";
import { useHouseScene, type HouseScene, type Spot } from "@/app/hooks/use-house-scene";
import { useOpenSound } from "@/app/hooks/use-ui-sounds";
import { useSavedName } from "@/app/hooks/use-saved-name";
import { useTilePattern } from "@/app/hooks/use-tile-pattern";
import { SHEETS } from "@/app/lib/sprites";
import type { LootRule } from "@/app/types/loot";

type Props = {
  connected: boolean;
  error: string | null;
  rooms: RoomSummary[];
  // Entrou numa sala: o boneco corre até a porta, ela abre e a luz de fora toma a tela.
  leaving?: boolean;
  onRefresh: () => void;
  onCreate: (username: string, name: string, isPrivate: boolean, password: string | undefined, capturesToWin: CaptureGoal, lootRule: LootRule) => void;
  onJoin: (username: string, code: string, password?: string) => void;
};

const REFRESH_MS = 3000;
const SPOTS: Record<Spot, { label: string; frame: string }> = {
  estante: { label: "Manual", frame: "estante" },
  mesa: { label: "Criar sala", frame: "mesa" },
  quadro: { label: "Salas abertas", frame: "quadro" },
  porta: { label: "Entrar com código", frame: "porta-0" },
};
const SPOT_ORDER: Spot[] = ["estante", "mesa", "quadro", "porta"];

// Tela inicial: o seu boneco dentro da casa. A estante abre o manual e as outras três coisas abrem
// as portas para jogar. Ao clicar, o boneco anda até ela e o painel abre por cima da cena.
export function HomeScreen({ connected, error, rooms, leaving = false, onRefresh, onCreate, onJoin }: Props) {
  const [name, setName] = useSavedName();
  const valid = NAME_PATTERN.test(name.trim()) && connected;
  const username = name.trim();
  const { room, register, ...scene } = useHouseScene(leaving);
  useOpenSound(scene.open !== null);
  // Sala privada pedindo senha: o campo de senha aparece no painel do código.
  const needsPassword = error === "Senha errada";

  useEffect(() => {
    if (!connected) return;
    onRefresh();
    const timer = window.setInterval(onRefresh, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [connected, onRefresh]);

  const panels: Record<Spot, ReactNode> = {
    estante: <GameManual />,
    mesa: <CreateRoomCard name={username} disabled={!valid} onCreate={(room, isPrivate, password, capturesToWin, lootRule) => onCreate(username, room, isPrivate, password, capturesToWin, lootRule)} />,
    quadro: <RoomList rooms={rooms} disabled={!valid} onJoin={(code) => onJoin(username, code)} />,
    porta: <CodeCard disabled={!valid} needsPassword={needsPassword} onJoin={(code, password) => onJoin(username, code, password)} />,
  };

  return (
    <HouseRoom roomRef={room} register={register} scene={scene} leaving={leaving}>
      <header className="relative z-10 flex w-full flex-col items-center gap-3 px-3 pt-4">
        <GameTitle />
        <NameCard name={name} onChange={setName} />
        {error && <p role="alert" className="border-4 border-red-500/80 bg-[#1c1326]/95 px-4 py-2 font-bold text-red-300">{error}</p>}
        {!connected && <p className="lobby-dots bg-[#1c1326]/80 px-3 py-1 text-sm font-bold text-violet-200">Conectando ao servidor</p>}
      </header>
      {scene.open && (
        <div data-menu-overlay className="menu-overlay absolute inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/60 p-3 sm:items-center" onClick={scene.close}>
          <div className="flex w-full max-w-md flex-col gap-2" onClick={(event) => event.stopPropagation()}>
            {panels[scene.open]}
            <button type="button" onClick={scene.close} className="menu-button self-center bg-[#3b2a4f] px-5 py-2 font-black uppercase tracking-widest text-violet-100">
              ← Voltar
            </button>
          </div>
        </div>
      )}
    </HouseRoom>
  );
}

// A casa por dentro: parede de tijolo com as tochas, as três coisas clicáveis, o piso e o boneco.
type RoomProps = { roomRef: RefObject<HTMLElement | null>; register: (spot: Spot) => (element: HTMLButtonElement | null) => void; scene: HouseScene; leaving: boolean; children: ReactNode };

function HouseRoom({ roomRef, register, scene, leaving, children }: RoomProps) {
  const wall = useTilePattern(SHEETS.cenariosMenu, [["parede"]]);
  const floor = useTilePattern(SHEETS.cenariosMenu, [["piso"]]);
  const trim = useTilePattern(SHEETS.cenariosMenu, [["rodape"]]);
  const tile = "calc(var(--px) * 16)";
  return (
    <main
      ref={roomRef}
      data-screen="menu-casa"
      className={`menu-scene relative flex min-h-dvh flex-col overflow-hidden ${leaving ? "" : "menu-fade-in"}`}
      style={{ backgroundColor: "#7e4634", ...(wall && { backgroundImage: `url(${wall})`, backgroundSize: tile, imageRendering: "pixelated" }) }}
    >
      <div aria-hidden="true" className="menu-house-light pointer-events-none absolute inset-0" />
      {children}
      <div className="relative z-10 mt-auto flex w-full items-end justify-evenly gap-1 px-1 pt-10">
        <Torch className="hidden sm:block" />
        {SPOT_ORDER.map((spot) => (
          <SpotButton key={spot} spot={spot} door={scene.door} buttonRef={register(spot)} onGo={scene.go} />
        ))}
        <Torch offset={2} className="hidden sm:block" />
      </div>
      <div aria-hidden="true" className="relative z-0 w-full shrink-0" style={{ height: "calc(var(--px) * 36)", backgroundColor: "#a46c3a", ...(floor && { backgroundImage: `url(${floor})`, backgroundSize: tile, imageRendering: "pixelated" }) }}>
        <div className="absolute inset-x-0 top-0" style={{ height: "calc(var(--px) * 6)", marginTop: "calc(var(--px) * -3)", ...(trim && { backgroundImage: `url(${trim})`, backgroundSize: `${tile} 100%`, imageRendering: "pixelated" }) }} />
      </div>
      <SceneHero
        team="vermelho"
        walking={scene.walking}
        className={`menu-hero absolute z-20 ${leaving ? "menu-hero-leaving" : ""}`}
        style={{ left: `${scene.heroX * 100}%`, bottom: "calc(var(--px) * 22)" }}
      />
      {leaving && <div aria-hidden="true" className="menu-door-light pointer-events-none absolute inset-0 z-40" style={{ "--door-x": `${scene.heroX * 100}%` } as CSSProperties} />}
    </main>
  );
}

// Uma coisa clicável da casa, com a plaquinha dizendo o que ela faz.
function SpotButton({ spot, door, buttonRef, onGo }: { spot: Spot; door: number; buttonRef: (element: HTMLButtonElement | null) => void; onGo: (spot: Spot) => void }) {
  const info = SPOTS[spot];
  const frame = spot === "porta" ? `porta-${door}` : info.frame;
  return (
    <button
      type="button"
      ref={buttonRef}
      data-spot={spot}
      onClick={() => onGo(spot)}
      className="menu-spot group flex flex-col items-center gap-1"
      // O quadro fica pendurado na parede; a mesa e a porta, no chão (um pouco para dentro do piso).
      style={{ marginBottom: spot === "quadro" ? "calc(var(--px) * 22)" : "calc(var(--px) * -4)" }}
    >
      <span className="menu-spot-label border-2 border-[#fbbf24]/80 bg-[#140d1c]/95 px-2 py-1 text-[11px] font-black uppercase tracking-wider text-[#fde68a] shadow-[0_0_0_2px_#0e0914] sm:text-sm">{info.label}</span>
      <ScenePiece frame={frame} className="menu-spot-art" />
    </button>
  );
}
