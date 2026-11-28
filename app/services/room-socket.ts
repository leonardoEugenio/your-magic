import { randomUUID } from "node:crypto";
import { WebSocket, type WebSocketServer } from "ws";
import { chooseTeam, createRoom, joinRoom, leaveRoom, ROOM_ERROR_MESSAGES, roomSnapshot, type Room } from "@/app/game/room";
import { parseClientMessage, type ClientMessage, type ServerMessage } from "@/app/lib/room-messages";
import type { RoomResult } from "@/app/types/room";

function send(socket: WebSocket, message: ServerMessage) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function broadcastRoom(wss: WebSocketServer, room: Room) {
  const message: ServerMessage = { type: "room", room: roomSnapshot(room) };
  wss.clients.forEach((client) => send(client, message));
}

function sendError(socket: WebSocket, result: Extract<RoomResult<unknown>, { ok: false }>) {
  send(socket, { type: "error", code: result.error, message: ROOM_ERROR_MESSAGES[result.error] });
}

function applyMessage(room: Room, playerId: string, message: Exclude<ClientMessage, { type: "move" }>) {
  if (message.type === "join") return joinRoom(room, message.username, playerId);
  return chooseTeam(room, playerId, message.team);
}

export function attachRoomSocket(wss: WebSocketServer, room: Room = createRoom()) {
  wss.on("connection", (socket) => {
    const playerId = randomUUID();

    socket.on("message", (data) => {
      const message = parseClientMessage(String(data));
      if (!message) {
        send(socket, { type: "error", code: "MENSAGEM_INVALIDA", message: "Mensagem inválida" });
        return;
      }
      if (message.type === "move") return;
      if (message.type === "join" && room.players.has(playerId)) return;

      const result = applyMessage(room, playerId, message);
      if (!result.ok) return sendError(socket, result);
      if (message.type === "join") send(socket, { type: "joined", player: result.value });
      broadcastRoom(wss, room);
    });

    socket.on("close", () => {
      if (!room.players.has(playerId)) return;
      leaveRoom(room, playerId);
      broadcastRoom(wss, room);
    });
  });
}
