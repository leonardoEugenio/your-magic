"use client";

import { InventoryHero } from "@/app/components/cave/inventory-hero";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { MAX_PLAYERS } from "@/app/game/lobby";
import type { LobbyView } from "@/app/game/lobby";
import type { Team } from "@/app/types/room";

const SLOTS = MAX_PLAYERS / 2;
const LOOK: Record<Team, { label: string; border: string; glow: string; bg: string }> = {
  vermelho: { label: "Time Vermelho", border: "#ef4444", glow: "rgba(239,68,68,0.35)", bg: "#2a1418" },
  azul: { label: "Time Azul", border: "#3b82f6", glow: "rgba(59,130,246,0.35)", bg: "#141c2e" },
};

// Um time do lobby: as 5 vagas, com o boneco e o nome de quem está nelas (coroa no
// anfitrião, "você" no seu). Clicar no time (ou numa vaga vazia dele) troca você de time.
export function LobbyTeam({ lobby, team, onPick }: { lobby: LobbyView; team: Team; onPick: (team: Team) => void }) {
  const look = LOOK[team];
  const players = lobby.players.filter((player) => player.team === team);
  const mine = lobby.players.find((player) => player.id === lobby.you)?.team === team;
  return (
    <section aria-label={look.label} className="flex flex-1 flex-col gap-2 border-4 p-3" style={{ borderColor: look.border, background: look.bg, boxShadow: `0 0 0 3px #0e0914, 0 0 24px ${look.glow}` }}>
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-black uppercase tracking-widest text-white">{look.label}</h3>
        <span className="font-mono text-sm font-bold text-white/70">{players.length}/{SLOTS}</span>
      </header>
      <ol className="grid grid-cols-5 gap-2">
        {Array.from({ length: SLOTS }, (_, i) => <Slot key={players[i]?.id ?? `vaga-${i}`} lobby={lobby} player={players[i]} team={team} canJoin={!mine && players.length < SLOTS} onPick={onPick} />)}
      </ol>
      {!mine && (
        <button type="button" disabled={players.length >= SLOTS} onClick={() => onPick(team)} className="menu-button py-2 font-black uppercase tracking-widest text-white" style={{ background: look.border }}>
          Entrar neste time
        </button>
      )}
    </section>
  );
}

type SlotProps = { lobby: LobbyView; player?: LobbyView["players"][number]; team: Team; canJoin: boolean; onPick: (team: Team) => void };

function Slot({ lobby, player, team, canJoin, onPick }: SlotProps) {
  if (!player) {
    return (
      <li>
        <button type="button" aria-label="Vaga livre" disabled={!canJoin} onClick={() => onPick(team)} className="grid aspect-[3/4] w-full place-items-center border-4 border-dashed border-white/15 text-2xl font-black text-white/25 enabled:hover:border-white/40 enabled:hover:text-white/60">
          +
        </button>
      </li>
    );
  }
  const you = player.id === lobby.you;
  return (
    <li className="lobby-card flex flex-col items-center gap-1">
      <span className={`relative w-full border-4 bg-black/30 ${you ? "border-[#fde68a]" : "border-white/10"}`}>
        <InventoryHero team={team} weapon={null} weaponType={null} />
        {player.id === lobby.hostId && <ItemIcon frame="coroa" className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2" />}
      </span>
      <span className="w-full truncate text-center text-xs font-bold text-white" title={player.username}>{player.username}</span>
      {you && <span className="bg-[#fde68a] px-1 text-[9px] font-black uppercase text-[#1c1326]">você</span>}
    </li>
  );
}
