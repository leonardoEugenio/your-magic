import { randomUUID } from "node:crypto";
import type { WebSocket, WebSocketServer } from "ws";
import { createLobby, joinLobby, leaveLobby, LOBBY_ERROR_MESSAGES, lobbySummary, lobbyView, newCode, setLobbySkin, setLobbyTeam, type Lobby, type LobbyError } from "@/app/game/lobby";
import { parseClientMessage, type ClientMessage } from "@/app/lib/room-messages";
import { createCaveSession, type CaveSession } from "@/app/services/cave-session";
import { handleGameMessage, type Game } from "@/app/services/game-messages";
import { createViewSender, send } from "@/app/services/view-sender";
import { sendChat } from "@/app/services/chat-sender";
import { acceptsViewDelta } from "@/app/lib/view-delta";
import type { LootRule } from "@/app/types/loot";

export const TICK_MS = 50;

// Várias salas no mesmo servidor (app/game/lobby.ts). Cada uma tem as conexões dos
// seus jogadores e, enquanto joga, a própria caverna. O relógio do jogo anda todas
// as partidas juntas. Quem não está em sala nenhuma está na tela inicial.

type Room = { lobby: Lobby; sockets: Map<string, WebSocket>; game?: Game };

// `newSession` recebe a meta de bandeiras (be42) e a regra de saque (be56) da sala.
export function attachRoomSocket(wss: WebSocketServer, newSession: (capturesToWin: number, lootRule: LootRule) => CaveSession = (capturesToWin, lootRule) => createCaveSession({ capturesToWin, lootRule })) {
  const rooms = new Map<string, Room>();
  const roomOf = new Map<string, Room>();
  // Jogadores cujo navegador pediu a tela em pedaços (view-delta.ts).
  const inPieces = new Set<string>();

  const fail = (socket: WebSocket, error: LobbyError) => send(socket, { type: "error", code: error, message: LOBBY_ERROR_MESSAGES[error] });
  const publicRooms = () => [...rooms.values()].filter((room) => !room.lobby.isPrivate).map((room) => lobbySummary(room.lobby));
  const broadcastLobby = (room: Room) => room.sockets.forEach((socket, id) => send(socket, { type: "lobby", lobby: lobbyView(room.lobby, id) }));

  function startGame(room: Room) {
    const cave = newSession(room.lobby.capturesToWin, room.lobby.lootRule);
    room.game = { cave, views: createViewSender(room.sockets, cave, (id) => inPieces.has(id)), aimPending: false };
    room.lobby.phase = "playing";
    for (const player of room.lobby.players.values()) cave.enter(player.id, player.username, player.team, player.skin);
    broadcastLobby(room);
    room.game.views.now();
  }

  function endGame(room: Room) {
    room.game?.views.dispose();
    room.game = undefined;
    room.lobby.phase = "lobby";
    broadcastLobby(room);
  }

  function leave(playerId: string) {
    const room = roomOf.get(playerId);
    if (!room) return;
    roomOf.delete(playerId);
    room.sockets.delete(playerId);
    room.game?.views.forget(playerId);
    room.game?.cave.leave(playerId);
    if (leaveLobby(room.lobby, playerId)) {
      room.game?.views.dispose();
      rooms.delete(room.lobby.code);
      return;
    }
    broadcastLobby(room);
    room.game?.views.now();
  }

  function enter(room: Room, socket: WebSocket, playerId: string) {
    room.sockets.set(playerId, socket);
    roomOf.set(playerId, room);
    broadcastLobby(room);
    const player = room.lobby.players.get(playerId);
    // Entrou com a partida rolando: vai direto para o jogo, no time com menos gente.
    if (room.game && player) {
      room.game.cave.enter(playerId, player.username, player.team, player.skin);
      room.game.views.now();
    }
  }

  // Mensagens do menu (lista, criar, entrar) e do lobby (time, começar, sair).
  function handleRoomMessage(socket: WebSocket, playerId: string, message: ClientMessage): boolean {
    if (message.type === "listRooms") return send(socket, { type: "rooms", rooms: publicRooms() }), true;
    if (message.type === "createRoom") {
      leave(playerId);
      const code = newCode((candidate) => rooms.has(candidate));
      const result = createLobby(code, { id: playerId, username: message.username.trim() }, { name: message.name, isPrivate: message.isPrivate, password: message.password, capturesToWin: message.capturesToWin, lootRule: message.lootRule });
      if (!result.ok) return fail(socket, result.error), true;
      const room: Room = { lobby: result.value, sockets: new Map() };
      rooms.set(code, room);
      enter(room, socket, playerId);
      return true;
    }
    if (message.type === "joinRoom") {
      const room = rooms.get(message.code);
      if (!room) return fail(socket, "SALA_INEXISTENTE"), true;
      if (roomOf.get(playerId) === room) return true;
      leave(playerId);
      const result = joinLobby(room.lobby, { id: playerId, username: message.username.trim() }, message.password);
      if (!result.ok) return fail(socket, result.error), true;
      enter(room, socket, playerId);
      return true;
    }
    if (message.type === "leaveRoom") {
      leave(playerId);
      send(socket, { type: "left" });
      return true;
    }
    const room = roomOf.get(playerId);
    if (message.type === "chat") {
      // Só durante a partida.
      if (room?.game) sendChat(room, playerId, message.channel, message.text);
      return true;
    }
    if (message.type === "lobbyTeam" && room) {
      const result = setLobbyTeam(room.lobby, playerId, message.team);
      if (!result.ok) return fail(socket, result.error), true;
      // Na partida, trocar de time renasce na base do time novo.
      room.game?.cave.enter(playerId, result.value.username, message.team);
      broadcastLobby(room);
      room.game?.views.now();
      return true;
    }
    if (message.type === "lobbySkin" && room) {
      const result = setLobbySkin(room.lobby, playerId, message.skin);
      if (!result.ok) return fail(socket, result.error), true;
      room.game?.cave.setSkin(playerId, message.skin);
      broadcastLobby(room);
      room.game?.views.now();
      return true;
    }
    if (message.type === "startMatch" && room) {
      if (room.lobby.hostId !== playerId) return fail(socket, "SO_ANFITRIAO"), true;
      if (!room.game) startGame(room);
      return true;
    }
    return message.type === "lobbyTeam" || message.type === "lobbySkin" || message.type === "startMatch";
  }

  // Relógio do jogo (be08): a cada TICK_MS as partidas andam e quem vê recebe a view.
  const ticker = setInterval(() => {
    for (const room of rooms.values()) {
      const game = room.game;
      if (!game) continue;
      const changed = game.cave.step();
      if (game.cave.finished()) {
        endGame(room);
        continue;
      }
      if (!changed && !game.aimPending) {
        // Som sem mudança na tela (o clique da mineradora sem ninguém para receber): vai sozinho.
        game.views.sounds();
        continue;
      }
      game.aimPending = false;
      game.views.soon();
    }
  }, TICK_MS);
  ticker.unref?.();
  wss.on("close", () => {
    clearInterval(ticker);
    rooms.forEach((room) => room.game?.views.dispose());
  });

  wss.on("connection", (socket, request?: { url?: string }) => {
    const playerId = randomUUID();
    if (acceptsViewDelta(request?.url)) inPieces.add(playerId);

    socket.on("message", (data) => {
      const message = parseClientMessage(String(data));
      if (!message) {
        send(socket, { type: "error", code: "MENSAGEM_INVALIDA", message: "Mensagem inválida" });
        return;
      }
      if (message.type === "ping") {
        if (message.last !== undefined) roomOf.get(playerId)?.game?.cave.reportPing(playerId, message.last);
        return send(socket, { type: "pong", t: message.t });
      }
      if (handleRoomMessage(socket, playerId, message)) return;
      const game = roomOf.get(playerId)?.game;
      if (game) handleGameMessage(game, socket, playerId, message);
    });

    socket.on("close", () => {
      leave(playerId);
      inPieces.delete(playerId);
    });
  });
}
