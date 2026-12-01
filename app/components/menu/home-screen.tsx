"use client";

import { useEffect } from "react";
import { CodeCard } from "@/app/components/menu/code-card";
import { CreateRoomCard } from "@/app/components/menu/create-room-card";
import { CaveBackdrop, GameTitle } from "@/app/components/menu/menu-panel";
import { NAME_PATTERN, NameCard } from "@/app/components/menu/name-card";
import { RoomList } from "@/app/components/menu/room-list";
import type { CaptureGoal, RoomSummary } from "@/app/game/lobby";
import { useSavedName } from "@/app/hooks/use-saved-name";

type Props = {
  connected: boolean;
  error: string | null;
  rooms: RoomSummary[];
  onRefresh: () => void;
  onCreate: (username: string, name: string, isPrivate: boolean, password: string | undefined, capturesToWin: CaptureGoal) => void;
  onJoin: (username: string, code: string, password?: string) => void;
};

const REFRESH_MS = 3000;

// Tela inicial: o seu nome (lembrado para a próxima vez) e as três portas para jogar:
// criar uma sala, entrar com o código de um amigo ou escolher uma das salas abertas.
export function HomeScreen({ connected, error, rooms, onRefresh, onCreate, onJoin }: Props) {
  const [name, setName] = useSavedName();
  const valid = NAME_PATTERN.test(name.trim()) && connected;
  // Sala privada pedindo senha: o campo de senha aparece no cartão do código.
  const needsPassword = error === "Senha errada";

  useEffect(() => {
    if (!connected) return;
    onRefresh();
    const timer = window.setInterval(onRefresh, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [connected, onRefresh]);

  const username = name.trim();
  return (
    <CaveBackdrop>
      <GameTitle />
      <NameCard name={name} onChange={setName} />
      {error && <p role="alert" className="border-4 border-red-500/80 bg-[#1c1326]/95 px-4 py-2 font-bold text-red-300">{error}</p>}
      {!connected && <p className="lobby-dots text-sm font-bold text-violet-300">Conectando ao servidor</p>}
      <div className="grid w-full gap-4 md:grid-cols-2 lg:grid-cols-3">
        <CreateRoomCard name={username} disabled={!valid} onCreate={(room, isPrivate, password, capturesToWin) => onCreate(username, room, isPrivate, password, capturesToWin)} />
        <CodeCard disabled={!valid} needsPassword={needsPassword} onJoin={(code, password) => onJoin(username, code, password)} />
        <RoomList rooms={rooms} disabled={!valid} onJoin={(code) => onJoin(username, code)} />
      </div>
    </CaveBackdrop>
  );
}
