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

  useEffect(() => {
    const socket = new WebSocket(socketUrl());
    socketRef.current = socket;
    socket.onopen = () => setConnected(true);
    socket.onclose = () => setConnected(false);
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as ServerMessage;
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

  return { connected, player, room, view, error, join, chooseTeam, move, attack, selectSlot, cycleSlot };
}
