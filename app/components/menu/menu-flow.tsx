"use client";

import { useEffect, useState } from "react";
import { HomeScreen } from "@/app/components/menu/home-screen";
import type { SkinId } from "@/app/game/skins";
import { LobbyScreen } from "@/app/components/menu/lobby-screen";
import { useMatchPrefetch, useMenuClickSound } from "@/app/hooks/use-ui-sounds";
import type { CaptureGoal, LobbyView, RoomSummary } from "@/app/game/lobby";
import type { Team } from "@/app/types/room";

// Quanto dura a saída da casa (o boneco corre até a porta, ela abre e a luz toma a tela)
// antes de a tela da sala aparecer.
export const LEAVE_HOUSE_MS = 1000;

type Props = {
  lobby: LobbyView | null;
  connected: boolean;
  error: string | null;
  rooms: RoomSummary[];
  onRefresh: () => void;
  onCreate: (username: string, name: string, isPrivate: boolean, password: string | undefined, capturesToWin: CaptureGoal) => void;
  onJoin: (username: string, code: string, password?: string) => void;
  onTeam: (team: Team) => void;
  onSkin: (skin: SkinId) => void;
  onStart: () => void;
  onLeave: () => void;
};

// As telas fora da partida e a passagem entre elas. Sem sala: a casa (tela inicial). Entrou
// numa sala: a casa toca a saída pela porta e só então aparece a sala, do lado de fora.
// Saiu da sala: volta para dentro da casa. Quem já chega dentro de uma sala (reconexão)
// vai direto para ela.
export function MenuFlow({ lobby, connected, error, rooms, onRefresh, onCreate, onJoin, onTeam, onSkin, onStart, onLeave }: Props) {
  useMenuClickSound();
  const [outside, setOutside] = useState(() => lobby !== null);
  const inRoom = lobby !== null;
  // A partida começa a baixar só com a sala já na tela (depois da passagem pela porta).
  useMatchPrefetch(inRoom && outside);

  // Saiu da sala: volta para dentro da casa na hora (ajuste de estado durante a renderização).
  if (!inRoom && outside) setOutside(false);

  useEffect(() => {
    if (!inRoom) return;
    const timer = window.setTimeout(() => setOutside(true), LEAVE_HOUSE_MS);
    return () => window.clearTimeout(timer);
  }, [inRoom]);

  if (lobby && outside) return <LobbyScreen lobby={lobby} error={error} onTeam={onTeam} onSkin={onSkin} onStart={onStart} onLeave={onLeave} />;
  return <HomeScreen connected={connected} error={error} rooms={rooms} leaving={inRoom} onRefresh={onRefresh} onCreate={onCreate} onJoin={onJoin} />;
}
