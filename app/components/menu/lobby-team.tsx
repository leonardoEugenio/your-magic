"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";
import { SkinFace } from "@/app/components/menu/skin-sprite";
import { MAX_PLAYERS } from "@/app/game/lobby";
import type { LobbyView } from "@/app/game/lobby";
import { buildingSheet } from "@/app/lib/sprites";
import type { Team } from "@/app/types/room";

const SLOTS = MAX_PLAYERS / 2;
const LOOK: Record<Team, { label: string; border: string; strip: string; glow: string; bg: string; dim: string }> = {
  vermelho: { label: "Time Vermelho", border: "#ef4444", strip: "#a82a36", glow: "rgba(239,68,68,0.35)", bg: "#2a1418", dim: "#6a1a34" },
  azul: { label: "Time Azul", border: "#3b82f6", strip: "#2a5cb4", glow: "rgba(59,130,246,0.35)", bg: "#141c2e", dim: "#1c3478" },
};

// Um time da sala: a bandeira e o nome na faixa da cor dele, e as 5 vagas, uma por linha, com o
// rosto do boneco e o nome de quem está nela (cabe o maior nome do jogo). A sua linha tem
// moldura dourada e "você"; o anfitrião tem a coroa. Clicar no botão (ou numa vaga livre) do
// outro time troca você de time.
export function LobbyTeam({ lobby, team, onPick }: { lobby: LobbyView; team: Team; onPick: (team: Team) => void }) {
  const look = LOOK[team];
  const players = lobby.players.filter((player) => player.team === team);
  const mine = lobby.players.find((player) => player.id === lobby.you)?.team === team;
  const canJoin = !mine && players.length < SLOTS;
  return (
    <section aria-label={look.label} className="flex min-w-0 flex-1 flex-col border-4" style={{ borderColor: look.border, background: look.bg, boxShadow: `0 0 0 3px #0e0914, 0 0 24px ${look.glow}` }}>
      <header className="flex items-center gap-2 px-2 py-1.5" style={{ background: look.strip }}>
        <ItemIcon frame="bandeira-1" sheet={buildingSheet(team)} className="-mt-4 h-12 w-8 shrink-0" />
        <h3 className="flex-1 text-base font-black uppercase tracking-widest text-white sm:text-lg">{look.label}</h3>
        <span className="font-mono text-sm font-bold text-white/80">{players.length}/{SLOTS}</span>
      </header>
      <ol className="flex flex-col gap-1.5 p-2">
        {Array.from({ length: SLOTS }, (_, i) => <Slot key={players[i]?.id ?? `vaga-${i}`} lobby={lobby} player={players[i]} team={team} canJoin={canJoin} onPick={onPick} />)}
      </ol>
      <footer className="mt-auto p-2 pt-0">
        {mine ? (
          <p className="py-2 text-center text-sm font-black uppercase tracking-widest" style={{ color: look.border }}>Você está neste time</p>
        ) : (
          <button type="button" disabled={!canJoin} onClick={() => onPick(team)} className="menu-button w-full py-2 font-black uppercase tracking-widest text-white" style={{ background: look.border }}>
            Entrar neste time
          </button>
        )}
      </footer>
    </section>
  );
}

type SlotProps = { lobby: LobbyView; player?: LobbyView["players"][number]; team: Team; canJoin: boolean; onPick: (team: Team) => void };

function Slot({ lobby, player, team, canJoin, onPick }: SlotProps) {
  if (!player) {
    return (
      <li>
        <button type="button" aria-label="Vaga livre" disabled={!canJoin} onClick={() => onPick(team)} className="flex h-10 w-full items-center justify-center border-2 border-dashed text-xs font-bold uppercase tracking-widest enabled:hover:brightness-150" style={{ borderColor: LOOK[team].dim, color: LOOK[team].border, opacity: 0.6 }}>
          + Vaga livre
        </button>
      </li>
    );
  }
  const you = player.id === lobby.you;
  return (
    <li className={`lobby-card flex h-10 items-center gap-2 border-2 bg-[#0e0914] pr-2 ${you ? "border-[#fde68a]" : "border-white/10"}`}>
      <SkinFace skin={player.skin} team={team} className="h-[2.1rem] w-10 shrink-0" />
      <span className={`min-w-0 flex-1 truncate font-bold ${you ? "text-[#fde68a]" : "text-white"}`} title={player.username}>{player.username}</span>
      {you && <span className="shrink-0 bg-[#fde68a] px-1 text-[10px] font-black uppercase text-[#1c1326]">você</span>}
      {player.id === lobby.hostId && <ItemIcon frame="coroa" className="h-6 w-6 shrink-0" />}
    </li>
  );
}
