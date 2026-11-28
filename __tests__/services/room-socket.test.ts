/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { attachRoomSocket } from "@/app/services/room-socket";
import type { ServerMessage } from "@/app/lib/room-messages";

type Client = { socket: WebSocket; next: (type: ServerMessage["type"]) => Promise<ServerMessage> };

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

beforeEach(async () => {
  wss = new WebSocketServer({ port: 0 });
  attachRoomSocket(wss);
  await new Promise((resolve) => wss.on("listening", resolve));
  url = `ws://localhost:${(wss.address() as AddressInfo).port}`;
});

afterEach(async () => {
  clients.splice(0).forEach((socket) => socket.terminate());
  await new Promise((resolve) => wss.close(resolve));
});

async function connect(): Promise<Client> {
  const socket = new WebSocket(url);
  clients.push(socket);
  const inbox: ServerMessage[] = [];
  socket.on("message", (data) => inbox.push(JSON.parse(String(data))));
  await new Promise((resolve) => socket.on("open", resolve));

  const next = (type: ServerMessage["type"]) =>
    new Promise<ServerMessage>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`sem mensagem ${type}`)), 2000);
      const poll = setInterval(() => {
        const index = inbox.findIndex((message) => message.type === type);
        if (index < 0) return;
        clearInterval(poll);
        clearTimeout(timer);
        resolve(inbox.splice(index, 1)[0]);
      }, 10);
    });
  return { socket, next };
}

function send(client: Client, message: object) {
  client.socket.send(JSON.stringify(message));
}

async function joined(username: string): Promise<Client> {
  const client = await connect();
  send(client, { type: "join", username });
  await client.next("joined");
  return client;
}

describe("servidor WebSocket da sala", () => {
  it("@spec:AC-002 recusa username inválido com a mensagem da tela", async () => {
    const client = await connect();
    send(client, { type: "join", username: "ab" });
    expect(await client.next("error")).toEqual({
      type: "error",
      code: "USERNAME_INVALIDO",
      message: "Username deve ter de 3 a 16 caracteres (letras, números ou _)",
    });
  });

  it("@spec:AC-003 recusa username repetido", async () => {
    await joined("merlin");
    const other = await connect();
    send(other, { type: "join", username: "MERLIN" });
    expect(await other.next("error")).toMatchObject({ code: "USERNAME_EM_USO", message: "Este username já está em uso" });
  });

  it("@spec:AC-005 avisa time cheio", async () => {
    for (let i = 0; i < 5; i++) send(await joined(`azul_${i}`), { type: "chooseTeam", team: "azul" });
    const late = await joined("atrasado");
    send(late, { type: "chooseTeam", team: "azul" });
    expect(await late.next("error")).toMatchObject({ code: "TIME_CHEIO", message: "Time cheio" });
  });

  it("@spec:AC-007 transmite a escolha de time para os outros jogadores", async () => {
    const merlin = await joined("merlin");
    const morgana = await joined("morgana");
    send(morgana, { type: "chooseTeam", team: "azul" });
    let room: ServerMessage;
    do room = await merlin.next("room");
    while (room.type === "room" && !room.room.players.some((p) => p.username === "morgana" && p.team === "azul"));
    expect(room).toBeDefined();
  });

  it("@spec:AC-008 conexão fechada remove o jogador para os demais", async () => {
    const merlin = await joined("merlin");
    const morgana = await joined("morgana");
    morgana.socket.close();
    let room: ServerMessage;
    do room = await merlin.next("room");
    while (room.type === "room" && room.room.players.some((p) => p.username === "morgana"));
    const again = await connect();
    send(again, { type: "join", username: "morgana" });
    expect(await again.next("joined")).toMatchObject({ player: { username: "morgana" } });
  });

  it("ignora mensagem malformada respondendo com erro", async () => {
    const client = await connect();
    client.socket.send("isso não é json");
    expect(await client.next("error")).toMatchObject({ code: "MENSAGEM_INVALIDA" });
  });
});
