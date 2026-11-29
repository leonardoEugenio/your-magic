/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import type { Team } from "@/app/types/room";
import { BEFORE_YARD_WALL, cellIn, digRight, step, walkTo, YARD_WALL } from "@/test-utils/socket-walk";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

type Client = TestClient;

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

// A janela tem o jogador no centro.
const CENTER_ROW = Math.floor(VIEW_HEIGHT / 2);
const CENTER_COL = Math.floor(VIEW_WIDTH / 2);

// Relógio falso: cada leitura avança 1 s, então nenhum intervalo de 100 ms atrapalha o teste.
const fakeClock = (time = 0) => () => (time += 1000);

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

const connect = () => connectTestClient(url, clients);

const send = sendMessage;

async function playerOnTeam(username: string, team: Team): Promise<Client> {
  const client = await connect();
  send(client, { type: "join", username });
  await client.next("joined");
  send(client, { type: "chooseTeam", team });
  return client;
}

// Soca a parede do quintal à direita (dois socos: vida 2, be11) e espera o ponto.
async function breakYardWall(client: Client) {
  [0, 1].forEach(() => send(client, { type: "attack", angle: 0 }));
  return client.viewWhere((view) => view.points === 1);
}

// Espera o servidor processar a saída de um jogador (a sala avisa quem ficou).
async function waitUntilGone(witness: Client, username: string) {
  for (;;) {
    const message = await witness.next("room");
    if (message.type === "room" && !message.room.players.some((p) => p.username === username)) return;
  }
}

describe("sessão da caverna no servidor", () => {
  it("@spec:AC-126 recebe o ângulo de mira e o devolve na visão do jogador", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    await merlin.viewWhere(() => true);

    send(merlin, { type: "attack", angle: 37 });
    const view = await merlin.viewWhere((candidate) => candidate.aimAngle === 37);

    expect(view.aimAngle).toBe(37);
  });

  it("@spec:AC-009 escolher o time leva o jogador para a base com a bandeira ao lado", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");

    const view = await merlin.viewWhere(() => true);
    // O jogador nasce na célula da base (3, 28); a bandeira vermelha fica em (5, 30).
    expect(view.rows[CENTER_ROW][CENTER_COL]).toBe(".");
    expect(view.rows[CENTER_ROW + 2][CENTER_COL + 2]).toBe("r");
    expect(view.team).toBe("vermelho");
    expect(view.points).toBe(0);
  });

  it("@spec:AC-022 trocar de time leva o jogador para a base azul e mantém os pontos", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    await merlin.viewWhere(() => true);
    // Sai da casa pela porta e cava 3 paredes do fim do quintal: 3 pontos de matéria.
    await walkTo(merlin, BEFORE_YARD_WALL);
    expect((await digRight(merlin, 3)).points).toBe(3);

    send(merlin, { type: "chooseTeam", team: "azul" });
    const view = await merlin.viewWhere((v) => v.team === "azul");

    expect(view.points).toBe(3);
    // Nasce na primeira célula da base azul (92, 28); a bandeira azul fica em (94, 30).
    expect(view.rows[CENTER_ROW][CENTER_COL]).toBe(".");
    expect(view.rows[CENTER_ROW + 2][CENTER_COL + 2]).toBe("b");
  });

  it("@spec:AC-015 parede quebrada por um jogador vira caminho para quem também a enxerga", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    const morgana = await playerOnTeam("morgana", "vermelho");
    // Os dois saem da casa; Morgana fica no quintal vendo a parede que Merlin vai socar.
    const before = await walkTo(morgana, { x: 16, y: 32 });
    expect(cellIn(before, YARD_WALL)).toBe("#");
    await walkTo(merlin, BEFORE_YARD_WALL);

    await breakYardWall(merlin);

    const after = await step(morgana, 0, 0);
    expect(cellIn(after, YARD_WALL)).toBe(".");
  });

  it("@spec:AC-019 só aparecem os jogadores à vista, e se veem quando um caminho aberto os liga", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    const morgana = await playerOnTeam("morgana", "azul");

    // Bases opostas, separadas por toda a caverna: ninguém vê ninguém.
    const merlinAlone = await merlin.viewWhere(() => true);
    const morganaAlone = await morgana.viewWhere(() => true);
    expect(merlinAlone.players).toEqual([]);
    expect(morganaAlone.players).toEqual([]);

    // Morgana vira vermelha: nasce ao lado de Merlin, na mesma base aberta.
    send(morgana, { type: "chooseTeam", team: "vermelho" });
    const merlinSees = await merlin.viewWhere((view) => view.players.length === 1);
    const morganaSees = await morgana.viewWhere((view) => view.players.length === 1);
    expect(merlinSees.players[0]).toMatchObject({ username: "morgana", team: "vermelho", x: CENTER_COL + 1, y: CENTER_ROW });
    expect(morganaSees.players[0]).toMatchObject({ username: "merlin", team: "vermelho", x: CENTER_COL - 1, y: CENTER_ROW });
  });

  it("@spec:AC-019 um jogador escondido atrás de paredes some da tela do outro", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    const morgana = await playerOnTeam("morgana", "vermelho");
    await merlin.viewWhere((view) => view.players.length === 1);

    // Merlin cava um túnel reto a partir do fim do quintal e entra nele; Morgana
    // fica no quintal, fora da linha do túnel, atrás da parede.
    await walkTo(merlin, BEFORE_YARD_WALL);
    await digRight(merlin, 3);
    const morganaHidden = await walkTo(morgana, { x: 17, y: 32 });
    const merlinDeep = await step(merlin, 0, 0);
    expect(merlinDeep.players).toEqual([]);
    expect(morganaHidden.players).toEqual([]);

    // Morgana entra na linha do túnel: o caminho aberto liga os dois.
    const morganaSees = await walkTo(morgana, { x: 17, y: 30 });
    const merlinSees = await step(merlin, 0, 0);
    expect(merlinSees.players[0].username).toBe("morgana");
    expect(morganaSees.players[0].username).toBe("merlin");
  });

  it("@spec:AC-023 caverna vazia ganha um mapa novo, sem as paredes quebradas antes", async () => {
    const witness = await connect();
    send(witness, { type: "join", username: "vigia" });
    await witness.next("joined");

    const merlin = await playerOnTeam("merlin", "vermelho");
    await walkTo(merlin, BEFORE_YARD_WALL);
    const broken = await breakYardWall(merlin);
    expect(cellIn(broken, YARD_WALL)).toBe(".");

    merlin.socket.close();
    await waitUntilGone(witness, "merlin");

    const morgana = await playerOnTeam("morgana", "vermelho");
    const fresh = await walkTo(morgana, BEFORE_YARD_WALL);
    expect(cellIn(fresh, YARD_WALL)).toBe("#");
    expect(fresh.points).toBe(0);
  });

  it("mantém as paredes quebradas enquanto ainda há alguém com time na caverna", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    const morgana = await playerOnTeam("morgana", "vermelho");
    await merlin.viewWhere((view) => view.players.length === 1);
    await walkTo(morgana, { x: 16, y: 32 });
    await walkTo(merlin, BEFORE_YARD_WALL);
    await breakYardWall(merlin);

    merlin.socket.close();
    await waitUntilGone(morgana, "merlin");
    // Morgana, no quintal, continua vendo a parede que Merlin quebrou aberta.
    const view = await step(morgana, 0, 0);
    expect(view.players).toEqual([]);
    expect(cellIn(view, YARD_WALL)).toBe(".");
  });

  it("não manda view nem aceita move de quem ainda não escolheu time", async () => {
    const client = await connect();
    send(client, { type: "join", username: "merlin" });
    await client.next("joined");
    send(client, { type: "move", dx: 0, dy: -1, seq: 1 });
    send(client, { type: "chooseTeam", team: "azul" });
    const view = await client.viewWhere(() => true);
    expect(view.points).toBe(0);
  });
});
