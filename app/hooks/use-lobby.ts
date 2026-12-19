"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSavedSkin } from "@/app/hooks/use-saved-skin";
import type { CaptureGoal, LobbyView, RoomSummary } from "@/app/game/lobby";
import type { ClientMessage, ServerMessage } from "@/app/lib/room-messages";
import type { LootRule } from "@/app/types/loot";
import type { Team } from "@/app/types/room";
import type { SkinId } from "@/app/game/skins";
import { preloadSkin } from "@/app/lib/skin-sheets";

// Salas do lado da tela: a lista das abertas, a sala onde estou (lobby) e os pedidos
// ao servidor (criar, entrar pelo código, trocar de time, começar, sair).
export function useLobby(send: (message: ClientMessage) => void) {
  const [lobby, setLobby] = useState<LobbyView | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);

  // Entrou numa sala (pelo lobby ou no meio da partida): a skin salva neste navegador passa a valer. O servidor começa todo mundo de aventureiro.
  const [savedSkin] = useSavedSkin();
  const syncedRoom = useRef<string | null>(null);
  useEffect(() => {
    if (!lobby) {
      syncedRoom.current = null;
      return;
    }
    if (syncedRoom.current === lobby.code) return;
    syncedRoom.current = lobby.code;
    const mine = lobby.players.find((player) => player.id === lobby.you)?.skin;
    if (mine !== undefined && mine !== savedSkin) send({ type: "lobbySkin", skin: savedSkin });
  }, [lobby, savedSkin, send]);

  // Mensagem do servidor sobre salas: guarda e devolve true (as outras seguem para o jogo).
  const handle = useCallback((message: ServerMessage): boolean => {
    if (message.type === "rooms") setRooms(message.rooms);
    else if (message.type === "lobby") {
      setLobby(message.lobby);
      // As folhas das skins de quem está na sala já vão baixando: na partida o desenho aparece na hora.
      for (const player of message.lobby.players) void preloadSkin(player.skin, player.team);
    }
    else if (message.type === "left") setLobby(null);
    else return false;
    return true;
  }, []);

  return {
    lobby,
    rooms,
    handle,
    listRooms: useCallback(() => send({ type: "listRooms" }), [send]),
    createRoom: useCallback((username: string, name: string, isPrivate: boolean, password: string | undefined, capturesToWin: CaptureGoal, lootRule?: LootRule) => send({ type: "createRoom", username, name, isPrivate, password, capturesToWin, lootRule }), [send]),
    joinRoom: useCallback((username: string, code: string, password?: string) => send({ type: "joinRoom", username, code, password }), [send]),
    leaveRoom: useCallback(() => send({ type: "leaveRoom" }), [send]),
    setTeam: useCallback((team: Team) => send({ type: "lobbyTeam", team }), [send]),
    setSkin: useCallback((skin: SkinId) => send({ type: "lobbySkin", skin }), [send]),
    startMatch: useCallback(() => send({ type: "startMatch" }), [send]),
  };
}
