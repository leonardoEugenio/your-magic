/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { punchValues } from "@/app/lib/weapon-schema";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import { createGeminiGenerator, type WeaponGenerator } from "@/app/services/weapon-generator";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

function fakeClock() {
  let time = 0;
  return () => (time += 1000);
}

// IA de teste: arma igual ao soco, com nome e preço pedidos.
function aiReturning(name: string, price: number) {
  return jest.fn<ReturnType<WeaponGenerator>, Parameters<WeaponGenerator>>(async () => ({
    ...punchValues(),
    name,
    description: "Arma de teste.",
    price,
  }));
}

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

async function redPlayer(username: string): Promise<TestClient> {
  const client = await connectTestClient(url, clients);
  sendMessage(client, { type: "join", username });
  await client.next("joined");
  sendMessage(client, { type: "chooseTeam", team: "vermelho" });
  await client.viewWhere(() => true);
  return client;
}

describe("forja no servidor", () => {
  it("@spec:AC-043 com pontos suficientes a arma vai para o espaço 2, é paga e fica na mão", async () => {
    const ai = aiReturning("Espada de fogo", 1);
    await startServer(ai);
    const merlin = await redPlayer("merlin");
    // Com a semente 42 o jogador vermelho nasce com parede logo acima: 1 ponto.
    sendMessage(merlin, { type: "move", direction: "up" });
    sendMessage(merlin, { type: "attack", angle: -90 });
    await merlin.viewWhere((view) => view.points === 1);

    sendMessage(merlin, { type: "forgeWeapon", prompt: "espada de fogo" });

    expect(await merlin.next("forgeResult")).toEqual({ type: "forgeResult", slot: 1, status: "pronta" });
    const view = await merlin.viewWhere((v) => v.slots[1] === "Espada de fogo");
    expect(view.points).toBe(0);
    expect(view.selectedSlot).toBe(1);
    expect(view.self.weapon).toBe("Espada de fogo");
    expect(ai).toHaveBeenCalledWith("espada de fogo");
  });

  it("@spec:AC-049 sem pontos a arma fica em construção no espaço 2", async () => {
    await startServer(aiReturning("Lança", 5));
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "lança" });

    expect(await merlin.next("forgeResult")).toEqual({ type: "forgeResult", slot: 1, status: "construindo" });
    const view = await merlin.viewWhere((v) => v.slots[1] === "Lança");
    expect(view.slotDetails[1]).toMatchObject({ progress: 0, price: 5, status: "construindo" });
    expect(view.selectedSlot).toBe(0);
  });

  it("@spec:AC-046 IA que falha não muda pontos nem barra", async () => {
    await startServer(async () => {
      throw new Error("fora do ar");
    });
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "espada" });

    expect(await merlin.next("error")).toMatchObject({
      code: "FORJA_FALHOU",
      message: "Não foi possível criar a arma. Tente de novo.",
    });
    sendMessage(merlin, { type: "selectSlot", slot: 2 });
    const view = await merlin.viewWhere((v) => v.selectedSlot === 2);
    expect(view.slots.slice(1)).toEqual(Array(8).fill(null));
    expect(view.points).toBe(0);
  });

  it("@spec:AC-069 o erro da API vai junto da falha, para o toast", async () => {
    await startServer(async () => {
      throw new Error("Gemini respondeu 429 RESOURCE_EXHAUSTED: Quota exceeded");
    });
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "espada" });

    expect(await merlin.next("error")).toMatchObject({
      code: "FORJA_FALHOU",
      detail: "Gemini respondeu 429 RESOURCE_EXHAUSTED: Quota exceeded",
    });
  });

  it("@spec:AC-047 com os 9 espaços ocupados avisa 'Sem espaço livre na barra' e não chama a IA", async () => {
    const ai = aiReturning("Lança", 1);
    await startServer(ai);
    const merlin = await redPlayer("merlin");
    // Semente 42: 12 paredes seguidas acima do vermelho. Andar contra a parede
    // bate (golpe automático): dois golpes quebram (vida 2) e o passo seguinte
    // anda até ela. 24 passos para cima = 8 paredes quebradas (uma a cada 3).
    for (let i = 0; i < 24; i++) sendMessage(merlin, { type: "move", direction: "up" });
    await merlin.viewWhere((view) => view.points === 8);
    for (let i = 0; i < 8; i++) {
      sendMessage(merlin, { type: "forgeWeapon", prompt: `lança ${i}` });
      expect(await merlin.next("forgeResult")).toMatchObject({ status: "pronta" });
    }

    sendMessage(merlin, { type: "forgeWeapon", prompt: "mais uma" });

    expect(await merlin.next("error")).toMatchObject({ code: "SEM_ESPACO", message: "Sem espaço livre na barra" });
    expect(ai).toHaveBeenCalledTimes(8);
  });

  it("@spec:AC-053 com uma arma em construção, outra é recusada sem chamar a IA", async () => {
    const ai = aiReturning("Lança", 5);
    await startServer(ai);
    const merlin = await redPlayer("merlin");
    sendMessage(merlin, { type: "forgeWeapon", prompt: "lança" });
    expect(await merlin.next("forgeResult")).toMatchObject({ status: "construindo" });

    sendMessage(merlin, { type: "forgeWeapon", prompt: "arco" });

    expect(await merlin.next("error")).toMatchObject({
      code: "CONSTRUCAO_EM_ANDAMENTO",
      message: "Termine a arma em construção primeiro",
    });
    expect(ai).toHaveBeenCalledTimes(1);
  });


  it("@spec:AC-045 um pedido por vez: o segundo, antes da resposta, é recusado", async () => {
    let answer: (value: unknown) => void = () => {};
    await startServer(() => new Promise((resolve) => (answer = resolve)));
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "espada" });
    sendMessage(merlin, { type: "forgeWeapon", prompt: "outra espada" });

    expect(await merlin.next("error")).toMatchObject({ code: "FORJA_OCUPADA" });
    answer({ ...punchValues(), name: "Espada", price: 3 });
    expect(await merlin.next("forgeResult")).toMatchObject({ slot: 1 });
  });

  it("@spec:AC-058 sem GEMINI_API_KEY a forja falha e o jogo continua", async () => {
    const fetch = jest.fn();
    await startServer(createGeminiGenerator({ apiKey: undefined, fetch }));
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "espada" });

    expect(await merlin.next("error")).toMatchObject({ code: "FORJA_FALHOU" });
    expect(fetch).not.toHaveBeenCalled();
    sendMessage(merlin, { type: "selectSlot", slot: 4 });
    expect((await merlin.viewWhere((v) => v.selectedSlot === 4)).selectedSlot).toBe(4);
  });

  it("@spec:AC-045 prompt curto demais não chega à IA", async () => {
    const ai = aiReturning("X", 1);
    await startServer(ai);
    const merlin = await redPlayer("merlin");

    sendMessage(merlin, { type: "forgeWeapon", prompt: "  a " });

    expect(await merlin.next("error")).toMatchObject({ code: "MENSAGEM_INVALIDA" });
    expect(ai).not.toHaveBeenCalled();
  });
});
