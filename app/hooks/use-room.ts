"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientMessage, ServerMessage } from "@/app/lib/room-messages";
import type { Direction, PlayerView } from "@/app/types/cave";
import type { Player, RoomSnapshot, Team } from "@/app/types/room";

const EMPTY_ROOM: RoomSnapshot = { players: [] };

function socketUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

export function useRoom() {
  const socketRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [player, setPlayer] = useState<Player | null>(null);
  const [room, setRoom] = useState<RoomSnapshot>(EMPTY_ROOM);
  const [view, setView] = useState<PlayerView | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Forja: pedido à IA em andamento e o último erro dela (fica na própria forja).
  const forgingRef = useRef(false);
  const [forging, setForging] = useState(false);
  const [forgeError, setForgeError] = useState<string | null>(null);
  // Espaço (índice) da última arma criada com sucesso; o custo sai dos detalhes dele.
  const [forgeSuccess, setForgeSuccess] = useState<{ slot: number } | null>(null);
  // Erro da API da IA para o toast; `id` muda a cada erro (reinicia o tempo).
  const [apiError, setApiError] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    const socket = new WebSocket(socketUrl());
    socketRef.current = socket;
    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as ServerMessage;
      if (forgingRef.current && (message.type === "error" || message.type === "forgeResult")) {
        forgingRef.current = false;
        setForging(false);
        setForgeError(message.type === "error" ? message.message : null);
        setForgeSuccess(message.type === "forgeResult" ? { slot: message.slot } : null);
        const detail = message.type === "error" ? message.detail : undefined;
        if (detail) setApiError((previous) => ({ id: (previous?.id ?? 0) + 1, text: detail }));
        return;
      }
      if (message.type === "error") return setError(message.message);
      setError(null);
      if (message.type === "joined") setPlayer(message.player);
      if (message.type === "view") setView(message.view);
      if (message.type === "room") setRoom(message.room);
    };
    return () => socket.close();
  }, []);

  const send = useCallback((message: ClientMessage) => {
    socketRef.current?.send(JSON.stringify(message));
  }, []);

  const join = useCallback((username: string) => send({ type: "join", username }), [send]);
  const chooseTeam = useCallback((team: Team) => send({ type: "chooseTeam", team }), [send]);

  const move = useCallback((direction: Direction) => send({ type: "move", direction }), [send]);

  const attack = useCallback(() => send({ type: "attack" }), [send]);
  const selectSlot = useCallback((slot: number) => send({ type: "selectSlot", slot }), [send]);
  const cycleSlot = useCallback((delta: 1 | -1) => send({ type: "cycleSlot", delta }), [send]);
  const reload = useCallback(() => send({ type: "reload" }), [send]);

  const forgeWeapon = useCallback(
    (prompt: string) => {
      forgingRef.current = true;
      setForging(true);
      setForgeError(null);
      setForgeSuccess(null);
      send({ type: "forgeWeapon", prompt });
    },
    [send],
  );

  const forgedSlot = forgeSuccess ? view?.slotDetails[forgeSuccess.slot] : null;
  const forgeMessage = forgedSlot ? `${forgedSlot.name} criada — custa ${forgedSlot.price} pontos de matéria` : null;

  const dismissApiError = useCallback(() => setApiError(null), []);

  return {
    connected,
    player,
    room,
    view,
    error,
    forging,
    forgeError,
    forgeMessage,
    apiError,
    dismissApiError,
    join,
    chooseTeam,
    move,
    attack,
    selectSlot,
    cycleSlot,
    reload,
    forgeWeapon,
  };
}
