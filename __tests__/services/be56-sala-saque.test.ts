/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createCave } from "@/app/game/cave";
import { attachRoomSocket } from "@/app/services/room-socket";
import type { Cave } from "@/app/types/cave";
import { connectTestClient, sendMessage } from "@/test-utils/ws-client";

// be56: a regra de saque escolhida na criação da sala chega ao lobby e à partida.

// createCave continua o de verdade; o mock só guarda as cavernas criadas.
jest.mock("@/app/game/cave", () => {
  const actual = jest.requireActual("@/app/game/cave");
  return { ...actual, createCave: jest.fn(actual.createCave) };
});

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

const createRoom = (extra: object) => ({ type: "createRoom", username: "merlin", name: "", isPrivate: false, ...extra });

describe("be56 regra de saque na sala", () => {
  it("@spec:AC-529 quem está no lobby recebe a regra da sala e a partida usa ela", async () => {
    const lootRule = { mode: "parcial", percent: 30, loseMaterials: true };
    const host = await connectTestClient(url, clients);
    sendMessage(host, createRoom({ lootRule }));
    const created = await host.next("lobby");
    if (created.type !== "lobby") throw new Error("sem lobby");
    expect(created.lobby.lootRule).toEqual(lootRule);

    const guest = await connectTestClient(url, clients);
    sendMessage(guest, { type: "joinRoom", username: "morgana", code: created.lobby.code });
    expect(await guest.next("lobby")).toMatchObject({ lobby: { lootRule } });

    sendMessage(host, { type: "startMatch" });
    await host.next("view");
    const cave = jest.mocked(createCave).mock.results.at(-1)?.value as Cave;
    expect(cave.lootRule).toEqual(lootRule);
  });

  it("@spec:AC-530 o servidor recusa modo ou porcentagem inválidos e não cria a sala", async () => {
    const client = await connectTestClient(url, clients);
    const invalid = [
      { mode: "metade", loseMaterials: true },
      { mode: "parcial", loseMaterials: true },
      { mode: "parcial", percent: 0, loseMaterials: true },
      { mode: "parcial", percent: 101, loseMaterials: true },
      { mode: "parcial", percent: 2.5, loseMaterials: true },
      { mode: "parcial", percent: "50", loseMaterials: true },
    ];
    for (const lootRule of invalid) {
      sendMessage(client, createRoom({ lootRule }));
      expect(await client.next("error")).toEqual({ type: "error", code: "MENSAGEM_INVALIDA", message: "Mensagem inválida" });
    }
    sendMessage(client, { type: "listRooms" });
    expect(await client.next("rooms")).toEqual({ type: "rooms", rooms: [] });
  });
});
