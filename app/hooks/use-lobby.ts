"use client";

import { useCallback, useState } from "react";
import type { CaptureGoal, LobbyView, RoomSummary } from "@/app/game/lobby";
import type { ClientMessage, ServerMessage } from "@/app/lib/room-messages";
import type { LootRule } from "@/app/types/loot";
import type { Team } from "@/app/types/room";

// Salas do lado da tela: a lista das abertas, a sala onde estou (lobby) e os pedidos
// ao servidor (criar, entrar pelo código, trocar de time, começar, sair).
export function useLobby(send: (message: ClientMessage) => void) {
  const [lobby, setLobby] = useState<LobbyView | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);

  // Mensagem do servidor sobre salas: guarda e devolve true (as outras seguem para o jogo).
  const handle = useCallback((message: ServerMessage): boolean => {
    if (message.type === "rooms") setRooms(message.rooms);
    else if (message.type === "lobby") setLobby(message.lobby);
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
    startMatch: useCallback(() => send({ type: "startMatch" }), [send]),
  };
}
