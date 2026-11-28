/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { normalizeWeapon } from "@/app/game/weapon";
import { punchValues } from "@/app/lib/weapon-schema";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import type { WeaponGenerator } from "@/app/services/weapon-generator";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

const CENTER_ROW = Math.floor(VIEW_HEIGHT / 2);
const CENTER_COL = Math.floor(VIEW_WIDTH / 2);

// Relógio falso: cada leitura avança 1 s (intervalos e passos do projétil passam na hora).
function fakeClock() {
  let time = 0;
  return () => (time += 1000);
}

// IA de teste: arco (arma de distância) de alcance 3, 2 tiros por carga.
function bowAnswer(ammoCost: number) {
  return { ...punchValues(), name: "Arco", weapon_type: "projetil", damage: 2, max_range: 3, ammo_capacity: 2, ammo_cost: ammoCost, price: 1 };
}

function bow(ammoCost: number): WeaponGenerator {
  return async () => bowAnswer(ammoCost);
}

// O preço cobrado é o piso do servidor (a IA pede só 1).
const BOW_PRICE = normalizeWeapon(bowAnswer(1)).price;

async function startServer(generateWeapon: WeaponGenerator) {
  wss = new WebSocketServer({ port: 0 });
  attachRoomSocket(wss, createRoom(), createCaveSession({ seed: 42, now: fakeClock(), generateWeapon }));
  await new Promise((resolve) => wss.on("listening", resolve));
  url = `ws://localhost:${(wss.address() as AddressInfo).port}`;
}

afterEach(async () => {
  clients.splice(0).forEach((socket) => socket.terminate());
  await new Promise((resolve) => wss.close(resolve));
});

// Vermelho da semente 42: 12 paredes seguidas acima. Andar contra a parede
// quebra (golpe automático) e o passo seguinte anda até ela. Junta o preço do
// arco assim e o compra. O arco vai para a mão virado para cima, com a próxima
// parede a duas células.
async function archer(): Promise<{ client: TestClient; view: PlayerView }> {
  const client = await connectTestClient(url, clients);
  sendMessage(client, { type: "join", username: "robin" });
  await client.next("joined");
  sendMessage(client, { type: "chooseTeam", team: "vermelho" });
  await client.viewWhere(() => true);
  // Encostar na parede acima bate (vida 2: racha e quebra) e o passo seguinte
  // anda até ela. Para depois de quebrar a última, sem entrar nela.
  const up = () => sendMessage(client, { type: "move", direction: "up" });
  up();
  up();
  for (let i = 1; i < BOW_PRICE; i++) {
    up();
    up();
    up();
  }
  await client.viewWhere((view) => view.points === BOW_PRICE);
  sendMessage(client, { type: "forgeWeapon", prompt: "arco" });
  await client.next("forgeResult");
  const view = await client.viewWhere((v) => v.self.weapon === "Arco" && v.points === 0);
  return { client, view };
}

describe("disparo e munição no servidor", () => {
  it("@spec:AC-074 o projétil voa no relógio do jogo, quebra a parede e dá matéria a quem atirou", async () => {
    await startServer(bow(1));
    const { client: robin, view: before } = await archer();
    expect(before.rows[CENTER_ROW - 2][CENTER_COL]).toBe("#");

    sendMessage(robin, { type: "attack", angle: -90 });

    const after = await robin.viewWhere((view) => view.points === 1);
    expect(after.rows[CENTER_ROW - 2][CENTER_COL]).toBe(".");
    expect(after.slotDetails[1]).toMatchObject({ ammo: 1, ammoCapacity: 2 });
    expect(after.projectiles).toHaveLength(0);
  });

  it("@spec:AC-080 R gasta matéria e enche a carga", async () => {
    await startServer(bow(1));
    const { client: robin } = await archer();
    sendMessage(robin, { type: "attack", angle: -90 });
    await robin.viewWhere((view) => view.points === 1);

    sendMessage(robin, { type: "reload" });

    const view = await robin.viewWhere((v) => v.slotDetails[1]?.ammo === 2);
    expect(view.points).toBe(0);
  });

  it("@spec:AC-081 R sem matéria suficiente avisa e não recarrega", async () => {
    await startServer(bow(5));
    const { client: robin } = await archer();
    sendMessage(robin, { type: "attack", angle: -90 });
    await robin.viewWhere((view) => view.points === 1);

    sendMessage(robin, { type: "reload" });

    expect(await robin.next("error")).toMatchObject({ code: "SEM_MATERIA", message: "Sem matéria para munição" });
    sendMessage(robin, { type: "selectSlot", slot: 0 });
    const view = await robin.viewWhere((v) => v.selectedSlot === 0);
    expect(view.slotDetails[1]).toMatchObject({ ammo: 1 });
    expect(view.points).toBe(1);
  });
});
