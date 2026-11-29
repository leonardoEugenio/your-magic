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

beforeEach(async () => {
  let time = 0;
  wss = new WebSocketServer({ port: 0 });
  attachRoomSocket(wss, createRoom(), createCaveSession({ seed: 42, now: () => (time += 1000) }));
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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("mira no próximo tick (be20)", () => {
  it("@spec:AC-236 várias miras no mesmo tick viram no máximo uma view, com a última mira", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    await merlin.viewWhere(() => true);
    const morgana = await playerOnTeam("morgana", "vermelho");
    await morgana.viewWhere((view) => view.players.length === 1);
    await merlin.viewWhere((view) => view.players.length === 1);
    await wait(120);

    const views: { players: { lookAngle?: number }[] }[] = [];
    morgana.socket.on("message", (data) => {
      const message = JSON.parse(String(data));
      if (message.type === "view") views.push(message.view);
    });
    sendMessage(merlin, { type: "aim", angle: 10 });
    sendMessage(merlin, { type: "aim", angle: 40 });
    sendMessage(merlin, { type: "aim", angle: 80 });
    await wait(200);

    expect(views.length).toBe(1);
    expect(views[0].players[0].lookAngle).toBe(80);
  });
});
