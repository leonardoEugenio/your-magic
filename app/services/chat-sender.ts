import type { WebSocket } from "ws";
import { chatRecipients } from "@/app/game/chat";
import type { Lobby } from "@/app/game/lobby";
import { send } from "@/app/services/view-sender";
import type { ChatChannel } from "@/app/types/chat";

type ChatRoom = { lobby: Lobby; sockets: Map<string, WebSocket> };

// be60: o nome e o time de quem escreve vêm da sala, nunca do cliente. Vale também para quem está morto.
export function sendChat(room: ChatRoom, playerId: string, channel: ChatChannel, text: string): void {
  const sender = room.lobby.players.get(playerId);
  if (!sender) return;
  const entry = { from: sender.username, team: sender.team, channel, text };
  for (const id of chatRecipients(room.lobby.players.values(), sender, channel)) {
    const socket = room.sockets.get(id);
    if (socket) send(socket, { type: "chat", entry });
  }
}
