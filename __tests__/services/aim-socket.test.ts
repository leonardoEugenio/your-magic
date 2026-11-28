/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import type { Team } from "@/app/types/room";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

function fakeClock() {
  let time = 0;
  return () => (time += 1000);
}

beforeEach(async () => {
  wss = new WebSocketServer({ port: 0 });
  attachRoomSocket(wss, createRoom(), createCaveSession({ seed: 42, now: fakeClock() }));
  await new Promise((resolve) => wss.on("listening", resolve));
  url = `ws://localhost:${(wss.address() as AddressInfo).port}`;
});

afterEach(async () => {
  clients.splice(0).forEach((socket) => socket.terminate());
  await new Promise((resolve) => wss.close(resolve));
});

async function playerOnTeam(username: string, team: Team): Promise<TestClient> {
  const client = await connectTestClient(url, clients);
  sendMessage(client, { type: "join", username });
  await client.next("joined");
  sendMessage(client, { type: "chooseTeam", team });
  return client;
}

// Os dois nascem lado a lado na base vermelha e se veem.
async function twoPlayers() {
  const merlin = await playerOnTeam("merlin", "vermelho");
  await merlin.viewWhere(() => true);
  const morgana = await playerOnTeam("morgana", "vermelho");
  await morgana.viewWhere((view) => view.players.length === 1);
  await merlin.viewWhere((view) => view.players.length === 1);
  return { merlin, morgana };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("mira no servidor (be15)", () => {
  it("@spec:AC-163 quando um jogador mexe a mira, o outro vê o rosto dele virar", async () => {
    const { merlin, morgana } = await twoPlayers();

    sendMessage(merlin, { type: "aim", angle: -90 });
    const seen = await morgana.viewWhere((view) => view.players[0]?.lookAngle === -90);
    expect(seen.players[0]).toMatchObject({ username: "merlin", lookAngle: -90 });
    // A direção do passo do merlin não mudou.
    expect(seen.players[0].facing).toBe("right");
  });

  it("@spec:AC-166 mira que muda menos de 1 grau não gera view para ninguém", async () => {
    const { merlin, morgana } = await twoPlayers();
    sendMessage(merlin, { type: "aim", angle: 30 });
    await morgana.viewWhere((view) => view.players[0]?.lookAngle === 30);

    let extra = 0;
    morgana.socket.on("message", () => (extra += 1));
    merlin.socket.on("message", () => (extra += 1));
    sendMessage(merlin, { type: "aim", angle: 30.4 });
    sendMessage(merlin, { type: "aim", angle: 30.8 });
    await wait(150);
    expect(extra).toBe(0);
  });

  it("@spec:AC-163 mira fora do intervalo é recusada", async () => {
    const { merlin } = await twoPlayers();
    sendMessage(merlin, { type: "aim", angle: 999 });
    const error = await merlin.next("error");
    expect(error).toMatchObject({ code: "MENSAGEM_INVALIDA" });
  });
});
