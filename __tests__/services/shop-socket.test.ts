/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import { earnPoints, step } from "@/test-utils/socket-walk";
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

async function redPlayer(username: string): Promise<TestClient> {
  const client = await connectTestClient(url, clients);
  sendMessage(client, { type: "join", username });
  await client.next("joined");
  sendMessage(client, { type: "chooseTeam", team: "vermelho" });
  await client.viewWhere(() => true);
  return client;
}

describe("loja no servidor", () => {
  it("@spec:AC-137 comprar com saldo põe o item pronto no primeiro espaço livre e na mão", async () => {
    const merlin = await redPlayer("merlin");
    await earnPoints(merlin, 8);

    sendMessage(merlin, { type: "buyItem", item: "picareta" });

    const view = await merlin.viewWhere((v) => v.points === 2);
    expect(view.slots[1]).toBe("Picareta");
    expect(view.selectedSlot).toBe(1);
    expect(view.slotDetails[1]).toMatchObject({ price: 6 });
  });

  it("@spec:AC-138 sem saldo o servidor recusa com 'Matéria insuficiente para comprar' e nada muda", async () => {
    const merlin = await redPlayer("merlin");
    await earnPoints(merlin, 5);

    sendMessage(merlin, { type: "buyItem", item: "picareta" });

    expect(await merlin.next("error")).toMatchObject({
      code: "MATERIA_INSUFICIENTE",
      message: "Matéria insuficiente para comprar",
    });
    // Um passo parado pede uma view nova sem mudar nada.
    const view = await step(merlin, 0, 0);
    expect(view.points).toBe(5);
    expect(view.slots[1]).toBeNull();
  });

  it("@spec:AC-139 item fora do catálogo é recusado como mensagem inválida", async () => {
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "buyItem", item: "cajado-supremo" });

    expect(await merlin.next("error")).toMatchObject({ code: "MENSAGEM_INVALIDA" });
  });

  it("@spec:AC-139 preço e atributos enviados pelo cliente são ignorados: vale o catálogo", async () => {
    const merlin = await redPlayer("merlin");
    await earnPoints(merlin, 8);

    sendMessage(merlin, { type: "buyItem", item: "picareta", price: 0, weapon: { price: 0, damage: 99 } });

    const view = await merlin.viewWhere((v) => v.slots[1] === "Picareta");
    expect(view.points).toBe(2);
    expect(view.slotDetails[1]).toMatchObject({ price: 6 });
  });

  it("@spec:AC-146 a tecla F detona os C4 do jogador e dá 1 ponto por parede quebrada", async () => {
    const merlin = await redPlayer("merlin");
    await earnPoints(merlin, 20);
    // be32: o C4 também cobra 5 de material industrial.
    sendMessage(merlin, { type: "cheat", id: "infiniteIndustrial", on: true });
    sendMessage(merlin, { type: "buyItem", item: "c4" });
    const bought = await merlin.viewWhere((v) => v.slots[1] === "C4");
    expect(bought.points).toBe(0);
    expect(bought.charges ?? []).toHaveLength(0);

    sendMessage(merlin, { type: "attack", angle: -90 });
    const planted = await merlin.viewWhere((v) => (v.charges ?? []).length === 1);
    // O C4 fica no túnel cavado, cercado de parede: a explosão quebra paredes.
    sendMessage(merlin, { type: "detonate" });

    const after = await merlin.viewWhere((v) => (v.charges ?? []).length === 0);
    expect(planted.charges).toHaveLength(1);
    expect(after.points).toBeGreaterThan(0);
    expect(after.slotDetails[1]).toMatchObject({ ammo: 2 });
  });
});
