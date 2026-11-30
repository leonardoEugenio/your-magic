import { randomUUID } from "node:crypto";
import { WebSocket, type WebSocketServer } from "ws";
import { chooseTeam, createRoom, joinRoom, leaveRoom, ROOM_ERROR_MESSAGES, roomSnapshot, type Room } from "@/app/game/room";
import {
  AMMO_ERROR_MESSAGES,
  BUILD_ERROR_CODE,
  BUILD_ERROR_MESSAGES,
  FORGE_ERROR_MESSAGES,
  SHOP_ERROR_MESSAGES,
  omitUnchangedSight,
  parseClientMessage,
  type ClientMessage,
  type ServerMessage,
} from "@/app/lib/room-messages";
import { createCaveSession, type CaveSession } from "@/app/services/cave-session";
import type { RoomResult } from "@/app/types/room";

export const TICK_MS = 50;

function send(socket: WebSocket, message: ServerMessage) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function broadcastRoom(wss: WebSocketServer, room: Room) {
  const message: ServerMessage = { type: "room", room: roomSnapshot(room) };
  wss.clients.forEach((client) => send(client, message));
}

// Cada jogador na caverna recebe a própria visão, já recortada pelo servidor.
// A visão do mapa (`sightRows`) só vai quando muda (be20).
function sendViews(sockets: Map<string, WebSocket>, cave: CaveSession, lastSight: Map<string, string[]>) {
  for (const id of cave.playerIds()) {
    const socket = sockets.get(id);
    const view = cave.viewFor(id);
    if (!socket || !view) continue;
    send(socket, { type: "view", view: omitUnchangedSight(view, lastSight.get(id)) });
    if (view.sightRows) lastSight.set(id, view.sightRows);
  }
  flushNotices(sockets, cave);
  flushSounds(sockets, cave);
}

// be29: cada jogador recebe os sons do mundo que estão ao alcance dele (a fila esvazia uma vez por envio).
function flushSounds(sockets: Map<string, WebSocket>, cave: CaveSession) {
  const events = cave.drainSounds();
  if (events.length === 0) return;
  for (const id of cave.playerIds()) {
    const socket = sockets.get(id);
    const sounds = socket ? cave.soundsFor(id, events) : [];
    if (socket && sounds.length > 0) send(socket, { type: "sounds", sounds });
  }
}

// Entrega os avisos da mineradora e da bateria: a um jogador ou ao time todo.
function flushNotices(sockets: Map<string, WebSocket>, cave: CaveSession) {
  for (const { code, team, playerId } of cave.drainNotices()) {
    for (const id of cave.playerIds()) {
      const target = sockets.get(id);
      if (target && (id === playerId || (team !== undefined && cave.teamOf(id) === team))) send(target, { type: "notice", code });
    }
  }
}

function sendError(socket: WebSocket, result: Extract<RoomResult<unknown>, { ok: false }>) {
  send(socket, { type: "error", code: result.error, message: ROOM_ERROR_MESSAGES[result.error] });
}

type RoomMessage = Extract<ClientMessage, { type: "join" | "chooseTeam" }>;

function applyMessage(room: Room, playerId: string, message: RoomMessage) {
  if (message.type === "join") return joinRoom(room, message.username, playerId);
  return chooseTeam(room, playerId, message.team);
}

export function attachRoomSocket(
  wss: WebSocketServer,
  room: Room = createRoom(),
  cave: CaveSession = createCaveSession(),
) {
  const sockets = new Map<string, WebSocket>();
  const lastSight = new Map<string, string[]>();
  // Miras aceitas esperam o próximo tick (be20): várias viram uma view só.
  let aimPending = false;

  // Relógio do jogo (be08): a cada TICK_MS os projéteis andam e quem os vê recebe a view.
  const ticker = setInterval(() => {
    const projectilesMoved = cave.step();
    if (!projectilesMoved && !aimPending) {
      // Som sem mudança na tela (o clique da mineradora sem ninguém para receber): vai sozinho.
      flushSounds(sockets, cave);
      return;
    }
    aimPending = false;
    sendViews(sockets, cave, lastSight);
  }, TICK_MS);
  ticker.unref?.();
  wss.on("close", () => clearInterval(ticker));

  wss.on("connection", (socket) => {
    const playerId = randomUUID();
    sockets.set(playerId, socket);

    socket.on("message", (data) => {
      const message = parseClientMessage(String(data));
      if (!message) {
        send(socket, { type: "error", code: "MENSAGEM_INVALIDA", message: "Mensagem inválida" });
        return;
      }
      // Na lápide só dá para renascer (quando o tempo acabar), medir o ping e trocar de time.
      if (message.type === "respawn") {
        if (cave.respawn(playerId)) sendViews(sockets, cave, lastSight);
        return;
      }
      const lying = cave.isDead(playerId);
      if (lying && message.type !== "ping" && message.type !== "chooseTeam" && message.type !== "join") return;
      if (message.type === "move") {
        if (cave.move(playerId, message.dx, message.dy, message.seq)) sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type === "aim") {
        if (cave.look(playerId, message.angle)) aimPending = true;
        return;
      }
      if (message.type === "attack") {
        if (cave.attack(playerId, message.angle, message.special)) sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type === "selectSlot") {
        if (cave.selectSlot(playerId, message.slot)) sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type === "ping") return send(socket, { type: "pong", t: message.t });
      if (message.type === "reload") {
        const result = cave.reload(playerId);
        if (result === "reloaded") sendViews(sockets, cave, lastSight);
        if (result === "no-matter") {
          send(socket, { type: "error", code: "SEM_MATERIA", message: AMMO_ERROR_MESSAGES.SEM_MATERIA });
        }
        if (result === "no-industrial") {
          send(socket, { type: "error", code: "SEM_INDUSTRIAL", message: AMMO_ERROR_MESSAGES.SEM_INDUSTRIAL });
        }
        return;
      }
      if (message.type === "buyItem") {
        const result = cave.buyItem(playerId, message.item);
        if (result === "bought") sendViews(sockets, cave, lastSight);
        if (result === "no-matter") {
          send(socket, { type: "error", code: "MATERIA_INSUFICIENTE", message: SHOP_ERROR_MESSAGES.MATERIA_INSUFICIENTE });
        }
        if (result === "no-industrial") {
          send(socket, { type: "error", code: "INDUSTRIAL_INSUFICIENTE", message: SHOP_ERROR_MESSAGES.INDUSTRIAL_INSUFICIENTE });
        }
        if (result === "no-slot") {
          send(socket, { type: "error", code: "SEM_ESPACO", message: SHOP_ERROR_MESSAGES.SEM_ESPACO });
        }
        return;
      }
      if (message.type === "cheat") {
        if (cave.setCheat(playerId, message.id, message.on)) sendViews(sockets, cave, lastSight);
        return;
      }
      cave.cheatTick(playerId);
      if (message.type === "build") {
        const result = cave.build(playerId, message.item, message.x, message.y, message.direction);
        if (result === "built") sendViews(sockets, cave, lastSight);
        const code = BUILD_ERROR_CODE[result];
        if (code) send(socket, { type: "error", code, message: BUILD_ERROR_MESSAGES[code] });
        return;
      }
      if (message.type === "dismantle") {
        if (cave.dismantle(playerId, message.x, message.y) === "dismantled") sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type === "detonate") {
        if (cave.detonate(playerId)) sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type === "forgeWeapon") {
        void cave.forgeWeapon(playerId, message.prompt).then((reply) => {
          if (!reply.ok) {
            send(socket, { type: "error", code: reply.code, message: FORGE_ERROR_MESSAGES[reply.code], detail: reply.detail });
            return;
          }
          send(socket, { type: "forgeResult", slot: reply.slot, status: reply.status });
          sendViews(sockets, cave, lastSight);
        });
        return;
      }
      if (message.type === "cycleSlot") {
        if (cave.cycleSlot(playerId, message.delta)) sendViews(sockets, cave, lastSight);
        return;
      }
      if (message.type !== "join" && message.type !== "chooseTeam") return;
      if (message.type === "join" && room.players.has(playerId)) return;

      const result = applyMessage(room, playerId, message);
      if (!result.ok) return sendError(socket, result);
      if (message.type === "join") send(socket, { type: "joined", player: result.value });
      broadcastRoom(wss, room);
      if (result.value.team) {
        cave.enter(playerId, result.value.username, result.value.team);
        sendViews(sockets, cave, lastSight);
      }
    });

    socket.on("close", () => {
      sockets.delete(playerId);
      lastSight.delete(playerId);
      if (!room.players.has(playerId)) return;
      leaveRoom(room, playerId);
      cave.leave(playerId);
      broadcastRoom(wss, room);
      sendViews(sockets, cave, lastSight);
    });
  });
}
