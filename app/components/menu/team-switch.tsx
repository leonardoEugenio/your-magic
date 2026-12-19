"use client";

import { LobbyTeam } from "@/app/components/menu/lobby-team";
import { SkinsButton } from "@/app/components/menu/skin-picker";
import type { SkinId } from "@/app/game/skins";
import type { LobbyView } from "@/app/game/lobby";
import type { Team } from "@/app/types/room";

// "Trocar de time" no meio da partida: os mesmos times do lobby por cima da caverna,
// voltar para o jogo ou sair da sala.
export function TeamSwitch({ lobby, onTeam, onSkin, onClose, onLeave }: { lobby: LobbyView; onTeam: (team: Team) => void; onSkin: (skin: SkinId) => void; onClose: () => void; onLeave: () => void }) {
  const me = lobby.players.find((player) => player.id === lobby.you);
  return (
    <div className="flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row">
        <LobbyTeam lobby={lobby} team="vermelho" onPick={onTeam} />
        <LobbyTeam lobby={lobby} team="azul" onPick={onTeam} />
      </div>
      <div className="flex justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onLeave} className="menu-button bg-[#7f1d1d] px-5 py-3 font-black uppercase tracking-widest text-white">Sair da sala</button>
          <SkinsButton team={me?.team ?? "vermelho"} current={me?.skin ?? "aventureiro"} onSkin={onSkin} />
        </div>
        <button type="button" onClick={onClose} className="menu-button bg-[#3b2a4f] px-5 py-3 font-black uppercase tracking-widest text-violet-100">Voltar para a caverna</button>
      </div>
    </div>
  );
}
