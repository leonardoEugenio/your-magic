"use client";

import { useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { LobbyTeam } from "@/app/components/menu/lobby-team";
import { CaveBackdrop } from "@/app/components/menu/menu-panel";
import type { LobbyView } from "@/app/game/lobby";
import type { Team } from "@/app/types/room";

type Props = { lobby: LobbyView; error: string | null; onTeam: (team: Team) => void; onStart: () => void; onLeave: () => void };

// Lobby da sala: o código grande para chamar os amigos (clicar copia), os dois times com
// quem já entrou e, embaixo, sair ou (só o anfitrião) começar a partida.
export function LobbyScreen({ lobby, error, onTeam, onStart, onLeave }: Props) {
  const host = lobby.players.find((player) => player.id === lobby.hostId);
  const isHost = lobby.hostId === lobby.you;
  return (
    <CaveBackdrop>
      <LobbyHeader lobby={lobby} />
      {error && <p role="alert" className="border-4 border-red-500/80 bg-[#1c1326]/95 px-4 py-2 font-bold text-red-300">{error}</p>}
      <div className="flex w-full flex-col gap-4 lg:flex-row">
        <LobbyTeam lobby={lobby} team="vermelho" onPick={onTeam} />
        <LobbyTeam lobby={lobby} team="azul" onPick={onTeam} />
      </div>
      <footer className="flex w-full flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onLeave} className="menu-button bg-[#3b2a4f] px-5 py-3 font-black uppercase tracking-widest text-violet-100">← Sair</button>
        {isHost ? (
          <button type="button" onClick={onStart} className="menu-button menu-start flex items-center gap-3 bg-[#d97706] px-8 py-4 text-xl font-black uppercase tracking-widest text-white">
            <ItemIcon frame="espadas" className="h-8 w-8" />
            Começar partida
          </button>
        ) : (
          <p className="lobby-dots border-4 border-[#3b2a4f] bg-[#140d1c]/95 px-5 py-3 font-bold text-violet-200">Esperando {host?.username ?? "o anfitrião"} começar</p>
        )}
      </footer>
    </CaveBackdrop>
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
    <header className="flex w-full flex-col items-center gap-2">
      <h1 className="flex items-center gap-2 text-center text-3xl font-black uppercase tracking-widest text-white sm:text-4xl">
        <ItemIcon frame={lobby.isPrivate ? "cadeado" : "cadeado-aberto"} className="h-9 w-9" />
        {lobby.name}
      </h1>
      <button type="button" onClick={copy} title="Copiar o código" className="menu-button flex items-center gap-3 bg-[#140d1c] px-5 py-2">
        <ItemIcon frame="chave" className="h-8 w-8" />
        <span className="font-mono text-4xl font-black tracking-[0.35em] text-[#fde68a]">{lobby.code}</span>
        <span className="text-xs font-bold uppercase text-violet-300">{copied ? "Copiado!" : "Copiar"}</span>
      </button>
      <p className="border-2 border-[#fbbf24]/70 bg-[#1c1326]/90 px-3 py-1 text-sm font-bold text-[#fde68a]">
        Vence quem capturar {lobby.capturesToWin} {lobby.capturesToWin === 1 ? "bandeira" : "bandeiras"}
      </p>
    </header>
  );
}
