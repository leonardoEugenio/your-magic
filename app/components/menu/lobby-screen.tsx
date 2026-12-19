"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { InfoTip } from "@/app/components/menu/info-tip";
import { LobbyTeam } from "@/app/components/menu/lobby-team";
import { lootRuleHelp, lootRuleSummary } from "@/app/components/menu/loot-rule-field";
import { SceneHero, ScenePiece } from "@/app/components/menu/scene-parts";
import { SkinsButton } from "@/app/components/menu/skin-picker";
import type { SkinId } from "@/app/game/skins";
import type { LobbyView } from "@/app/game/lobby";
import { useTilePattern } from "@/app/hooks/use-tile-pattern";
import { SHEETS } from "@/app/lib/sprites";
import type { Team } from "@/app/types/room";

type Props = { lobby: LobbyView; error: string | null; onTeam: (team: Team) => void; onSkin: (skin: SkinId) => void; onStart: () => void; onLeave: () => void };

// Quanto o boneco leva para sair pela porta e andar até o lado do painel.
const STEP_OUT_MS = 700;

// A sala, do lado de fora da casa: o painel de madeira com o código para chamar os amigos
// (clicar copia), os dois times lado a lado e, embaixo, sair ou (só o anfitrião) começar a
// partida. No chão da caverna, a frente da casa e o seu boneco, na cor do seu time.
export function LobbyScreen({ lobby, error, onTeam, onSkin, onStart, onLeave }: Props) {
  const host = lobby.players.find((player) => player.id === lobby.hostId);
  const isHost = lobby.hostId === lobby.you;
  const me = lobby.players.find((player) => player.id === lobby.you);
  const myTeam = me?.team ?? "vermelho";
  const mySkin = me?.skin ?? "aventureiro";
  return (
    <Yard team={myTeam} skin={mySkin}>
      <section aria-label="Painel da sala" className="menu-board menu-card relative z-10 mx-auto flex w-full max-w-4xl flex-col gap-3">
        <LobbyHeader lobby={lobby} />
        {error && <p role="alert" className="border-4 border-red-500/80 bg-[#1c1326]/95 px-4 py-2 font-bold text-red-300">{error}</p>}
        <div className="flex w-full flex-col items-stretch gap-3 md:flex-row">
          <LobbyTeam lobby={lobby} team="vermelho" onPick={onTeam} />
          <ItemIcon frame="espadas" className="hidden h-10 w-10 shrink-0 self-center md:block" />
          <LobbyTeam lobby={lobby} team="azul" onPick={onTeam} />
        </div>
        <footer className="flex w-full flex-wrap items-center justify-between gap-3">
          <LeaveAndSkins team={myTeam} skin={mySkin} onSkin={onSkin} onLeave={onLeave} />
          <MatchRules lobby={lobby} />
          {isHost ? (
            <button type="button" onClick={onStart} className="menu-button menu-start flex items-center gap-3 bg-[#d97706] px-6 py-3 text-lg font-black uppercase tracking-widest text-white">
              <ItemIcon frame="espadas" className="h-8 w-8" />
              Começar partida
            </button>
          ) : (
            <p className="lobby-dots border-4 border-[#3b2a4f] bg-[#140d1c]/95 px-4 py-3 font-bold text-violet-200">Esperando {host?.username ?? "o anfitrião"} começar</p>
          )}
        </footer>
      </section>
    </Yard>
  );
}

// Os botões da esquerda do rodapé: sair da sala e escolher a skin.
function LeaveAndSkins({ team, skin, onSkin, onLeave }: { team: Team; skin: SkinId; onSkin: (skin: SkinId) => void; onLeave: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={onLeave} className="menu-button bg-[#3b2a4f] px-5 py-3 font-black uppercase tracking-widest text-violet-100">← Sair</button>
      <SkinsButton team={team} current={skin} onSkin={onSkin} />
    </div>
  );
}

// No rodapé: a meta de bandeiras e, embaixo, a regra de saque da sala com o "?" que a explica (be56).
function MatchRules({ lobby }: { lobby: LobbyView }) {
  return (
    <div className="order-last flex w-full flex-col items-center gap-1 text-center text-sm font-bold text-[#fde68a] sm:order-none sm:w-auto">
      <p>
        Vence quem capturar {lobby.capturesToWin} {lobby.capturesToWin === 1 ? "bandeira" : "bandeiras"}
      </p>
      <div className="flex items-center gap-2">
        <p>{lootRuleSummary(lobby.lootRule)}</p>
        <InfoTip label="Regra de saque" text={lootRuleHelp(lobby.lootRule)} />
      </div>
    </div>
  );
}

// O lado de fora: parede de rocha da caverna, o painel no meio e, no chão, a casa e o boneco.
// Ao chegar, a luz da porta fecha em volta dela e o boneco sai andando até o lado do painel.
function Yard({ team, skin, children }: { team: Team; skin: SkinId; children: ReactNode }) {
  const rock = useTilePattern(SHEETS.tiles, [["rocha"]]);
  const ground = useTilePattern(SHEETS.tiles, [["chao-0", "chao-1"], ["chao-2", "chao-3"]]);
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setArrived(true), STEP_OUT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const tile = "calc(var(--px) * 16)";
  return (
    <main data-screen="menu-sala" className="menu-scene relative flex min-h-dvh flex-col overflow-x-hidden" style={{ backgroundColor: "#1f1729", ...(rock && { backgroundImage: `url(${rock})`, backgroundSize: tile, imageRendering: "pixelated" }) }}>
      <div aria-hidden="true" className="menu-glow pointer-events-none absolute inset-0" />
      {/* Em tela larga o painel deixa a frente da casa à mostra, à esquerda. */}
      <div className="relative z-10 flex flex-1 flex-col justify-center px-2 pt-3 sm:px-6 lg:pl-[calc(var(--px)*60)]">{children}</div>
      <div aria-hidden="true" className="relative z-0 w-full shrink-0" style={{ height: "calc(var(--px) * 44)", backgroundColor: "#3b2a4f", ...(ground && { backgroundImage: `url(${ground})`, backgroundSize: "calc(var(--px) * 32)", imageRendering: "pixelated" }) }}>
        <ScenePiece frame="fachada" className="absolute bottom-[calc(var(--px)*30)]" style={{ left: "calc(var(--px) * -40)" }} />
        <SceneHero team={team} skin={skin} walking={arrived ? null : "right"} className={`absolute ${arrived ? "" : "menu-step-out"}`} style={{ left: "calc(var(--px) * 66)", bottom: "calc(var(--px) * 26)" }} />
        <ScenePiece frame="deco-cristal" sheet={SHEETS.tiles} className="absolute bottom-[calc(var(--px)*8)] right-[8%]" />
        <ScenePiece frame="deco-cogumelo" sheet={SHEETS.tiles} className="absolute bottom-[calc(var(--px)*4)] left-[42%]" />
      </div>
      <div aria-hidden="true" className="menu-door-light-in pointer-events-none absolute inset-0 z-40" />
    </main>
  );
}

function LobbyHeader({ lobby }: { lobby: LobbyView }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(lobby.code).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <header className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <ItemIcon frame={lobby.isPrivate ? "cadeado" : "cadeado-aberto"} className="h-10 w-10 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-black uppercase tracking-widest text-white sm:text-3xl">{lobby.name}</h1>
          <p className="text-xs font-bold text-violet-300 sm:text-sm">Chame os amigos com este código</p>
        </div>
      </div>
      <button type="button" onClick={copy} title="Copiar o código" className="menu-button flex items-center gap-3 border-2 border-[#fbbf24]/80 bg-[#2a1c10] px-4 py-2">
        <ItemIcon frame="chave" className="h-8 w-8" />
        <span className="font-mono text-3xl font-black tracking-[0.3em] text-[#fde68a] sm:text-4xl">{lobby.code}</span>
        <span className="text-xs font-bold uppercase text-violet-200">{copied ? "Copiado!" : "Copiar"}</span>
      </button>
    </header>
  );
}
