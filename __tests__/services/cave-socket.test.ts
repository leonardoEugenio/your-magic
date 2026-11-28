/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { createRoom } from "@/app/game/room";
import type { ServerMessage } from "@/app/lib/room-messages";
import { createCaveSession } from "@/app/services/cave-session";
import { attachRoomSocket } from "@/app/services/room-socket";
import { VIEW_HEIGHT, VIEW_WIDTH, type Direction, type PlayerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

type Client = {
  socket: WebSocket;
  next: (type: ServerMessage["type"]) => Promise<ServerMessage>;
  // Espera uma view que satisfaça o teste, descartando as anteriores.
  viewWhere: (accept: (view: PlayerView) => boolean) => Promise<PlayerView>;
};

let wss: WebSocketServer;
let url: string;
const clients: WebSocket[] = [];

// A janela tem o jogador no centro.
const CENTER_ROW = Math.floor(VIEW_HEIGHT / 2);
const CENTER_COL = Math.floor(VIEW_WIDTH / 2);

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

  const viewWhere = async (accept: (view: PlayerView) => boolean) => {
    for (;;) {
      const message = await next("view");
      if (message.type === "view" && accept(message.view)) return message.view;
    }
  };
  return { socket, next, viewWhere };
}

function send(client: Client, message: object) {
  client.socket.send(JSON.stringify(message));
}

async function playerOnTeam(username: string, team: Team): Promise<Client> {
  const client = await connect();
  send(client, { type: "join", username });
  await client.next("joined");
  send(client, { type: "chooseTeam", team });
  return client;
}

function walk(client: Client, ...directions: Direction[]) {
  directions.forEach((direction) => send(client, { type: "move", direction }));
}

// Espera o servidor processar a saída de um jogador (a sala avisa quem ficou).
async function waitUntilGone(witness: Client, username: string) {
  for (;;) {
    const message = await witness.next("room");
    if (message.type === "room" && !message.room.players.some((p) => p.username === username)) return;
  }
}

describe("sessão da caverna no servidor", () => {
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
    // Soca 3 paredes para cima, andando entre os socos: 3 pontos de construção.
    walk(merlin, "up", "up", "up", "up", "up");
    await merlin.viewWhere((view) => view.points === 3);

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
    // Morgana nasce uma célula à direita de Merlin: a parede que Merlin vai socar
    // fica acima e à esquerda dela.
    const before = await morgana.viewWhere((view) => view.players.length === 1);
    expect(before.rows[CENTER_ROW - 1][CENTER_COL - 1]).toBe("#");

    walk(merlin, "up");

    const after = await morgana.viewWhere((view) => view.rows[CENTER_ROW - 1][CENTER_COL - 1] === ".");
    expect(after.rows[CENTER_ROW - 1][CENTER_COL - 1]).toBe(".");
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

    // Merlin cava um túnel reto para cima, deixando Morgana na base, atrás da parede.
    walk(merlin, "up", "up", "up", "up", "up", "up");
    const merlinDeep = await merlin.viewWhere((view) => view.rows[CENTER_ROW + 3]?.[CENTER_COL] === "." && view.players.length === 0);
    const morganaHidden = await morgana.viewWhere((view) => view.players.length === 0);
    expect(merlinDeep.players).toEqual([]);
    expect(morganaHidden.players).toEqual([]);

    // Morgana entra na linha do túnel: o caminho aberto liga os dois.
    walk(morgana, "left");
    const merlinSees = await merlin.viewWhere((view) => view.players.length === 1);
    const morganaSees = await morgana.viewWhere((view) => view.players.length === 1);
    expect(merlinSees.players[0].username).toBe("morgana");
    expect(morganaSees.players[0].username).toBe("merlin");
  });

  it("@spec:AC-023 caverna vazia ganha um mapa novo, sem as paredes quebradas antes", async () => {
    const witness = await connect();
    send(witness, { type: "join", username: "vigia" });
    await witness.next("joined");

    const merlin = await playerOnTeam("merlin", "vermelho");
    await merlin.viewWhere(() => true);
    walk(merlin, "up");
    const broken = await merlin.viewWhere((view) => view.points === 1);
    expect(broken.rows[CENTER_ROW - 1][CENTER_COL]).toBe(".");

    merlin.socket.close();
    await waitUntilGone(witness, "merlin");

    const morgana = await playerOnTeam("morgana", "vermelho");
    const fresh = await morgana.viewWhere(() => true);
    expect(fresh.rows[CENTER_ROW - 1][CENTER_COL]).toBe("#");
    expect(fresh.points).toBe(0);
  });

  it("mantém as paredes quebradas enquanto ainda há alguém com time na caverna", async () => {
    const merlin = await playerOnTeam("merlin", "vermelho");
    const morgana = await playerOnTeam("morgana", "vermelho");
    await merlin.viewWhere((view) => view.players.length === 1);
    walk(merlin, "up");
    await merlin.viewWhere((view) => view.points === 1);

    merlin.socket.close();
    // A parede que Merlin quebrou fica acima e à esquerda de Morgana.
    const view = await morgana.viewWhere((v) => v.players.length === 0);
    expect(view.rows[CENTER_ROW - 1][CENTER_COL - 1]).toBe(".");
  });

  it("não manda view nem aceita move de quem ainda não escolheu time", async () => {
    const client = await connect();
    send(client, { type: "join", username: "merlin" });
    await client.next("joined");
    walk(client, "up");
    send(client, { type: "chooseTeam", team: "azul" });
    const view = await client.viewWhere(() => true);
    expect(view.points).toBe(0);
  });
});
