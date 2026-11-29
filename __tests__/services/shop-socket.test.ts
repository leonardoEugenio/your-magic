/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { punchValues } from "@/app/lib/weapon-schema";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import type { WeaponGenerator } from "@/app/services/weapon-generator";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

function fakeClock() {
  let time = 0;
  return () => (time += 1000);
}

// IA de teste: arma barata (1 ponto) só para ocupar espaços da barra.
const cheapWeapon: WeaponGenerator = async () => ({
  ...punchValues(),
  name: "Graveto",
  description: "Arma de teste.",
  price: 1,
});

beforeEach(async () => {
  wss = new WebSocketServer({ port: 0 });
  attachRoomSocket(wss, createRoom(), createCaveSession({ seed: 42, now: fakeClock(), generateWeapon: cheapWeapon }));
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

// Semente 42: paredes seguidas acima do vermelho. Andando para cima (movimento
// livre, be15: 1/4 de célula por passo), o boneco encosta na parede e cada
// passo a mais bate nela (vida 2: dois golpes quebram, 1 ponto). Manda um
// passo por vez e espera a view, até chegar a `points` pontos.
const MAX_DIG_STEPS = 400;
let moveSeq = 0;

async function earnPoints(client: TestClient, points: number) {
  for (let i = 0; i < MAX_DIG_STEPS; i++) {
    sendMessage(client, { type: "move", dx: 0, dy: -1, seq: ++moveSeq });
    const view = await client.viewWhere(() => true);
    if (view.points >= points) return view;
  }
  throw new Error(`não juntou ${points} pontos em ${MAX_DIG_STEPS} passos`);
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
    sendMessage(merlin, { type: "move", dx: 0, dy: 0, seq: ++moveSeq });
    const view = await merlin.viewWhere(() => true);
    expect(view.points).toBe(5);
    expect(view.slots[1]).toBeNull();
  });

  it("@spec:AC-138 com a barra cheia o servidor recusa com 'Sem espaço livre na barra' e nada muda", async () => {
    const merlin = await redPlayer("merlin");
    await earnPoints(merlin, 8);
    for (let i = 0; i < 8; i++) {
      sendMessage(merlin, { type: "forgeWeapon", prompt: `graveto ${i}` });
      await merlin.next("forgeResult");
    }
    const full = await merlin.viewWhere((view) => view.slots.every((slot) => slot !== null));
    expect(full.points).toBe(0);
    // Saldo de sobra: só a barra cheia impede a compra.
    await earnPoints(merlin, 6);

    sendMessage(merlin, { type: "buyItem", item: "picareta" });

    expect(await merlin.next("error")).toMatchObject({
      code: "SEM_ESPACO",
      message: "Sem espaço livre na barra",
    });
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
