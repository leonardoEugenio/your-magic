/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import { BEFORE_YARD_WALL, cellIn, walkTo, YARD_WALL } from "@/test-utils/socket-walk";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];


// Relógio falso: cada leitura avança 1 s, então nenhum intervalo de 100 ms atrapalha o teste.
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

async function redPlayer(username: string): Promise<TestClient> {
  const client = await connectTestClient(url, clients);
  sendMessage(client, { type: "join", username });
  await client.next("joined");
  sendMessage(client, { type: "chooseTeam", team: "vermelho" });
  return client;
}

describe("bater e trocar de arma no servidor", () => {
  it("@spec:AC-013 Espaço soca a parede para onde o boneco está virado e dá 1 ponto", async () => {
    const merlin = await redPlayer("merlin");
    // Sai da casa e para encostado na primeira parede depois do quintal.
    const before = await walkTo(merlin, BEFORE_YARD_WALL);
    expect(cellIn(before, YARD_WALL)).toBe("#");

    // Dois socos (vida 2, be11) quebram a parede da direita.
    sendMessage(merlin, { type: "attack", angle: 0 });
    sendMessage(merlin, { type: "attack", angle: 0 });

    const after = await merlin.viewWhere((view) => view.points === 1);
    expect(cellIn(after, YARD_WALL)).toBe(".");
  });

  it("@spec:AC-027 teclas 1 a 9 selecionam o espaço pedido", async () => {
    const merlin = await redPlayer("merlin");
    const start = await merlin.viewWhere(() => true);
    expect(start.selectedSlot).toBe(0);

    sendMessage(merlin, { type: "selectSlot", slot: 3 });

    const view = await merlin.viewWhere((v) => v.selectedSlot === 3);
    expect(view.selectedSlot).toBe(3);
  });

  it("@spec:AC-028 rodinha passa para o próximo e o anterior, com volta nas pontas", async () => {
    const merlin = await redPlayer("merlin");
    sendMessage(merlin, { type: "selectSlot", slot: 8 });
    await merlin.viewWhere((view) => view.selectedSlot === 8);

    sendMessage(merlin, { type: "cycleSlot", delta: 1 });
    await merlin.viewWhere((view) => view.selectedSlot === 0);

    sendMessage(merlin, { type: "cycleSlot", delta: -1 });
    const view = await merlin.viewWhere((v) => v.selectedSlot === 8);
    expect(view.selectedSlot).toBe(8);
  });
});
