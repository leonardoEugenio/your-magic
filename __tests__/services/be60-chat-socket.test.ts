/**
 * @jest-environment node
 */
import { AddressInfo } from "node:net";
import { WebSocket, WebSocketServer } from "ws";
import { attachRoomSocket } from "@/app/services/room-socket";
import { connectTestClient, sendMessage, type TestClient } from "@/test-utils/ws-client";

// be60: quem recebe cada mensagem do chat é o servidor que decide.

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

// Sala em partida com merlin e arthur no mesmo time e morgana no outro.
async function match() {
  const merlin = await connectTestClient(url, clients);
  sendMessage(merlin, { type: "createRoom", username: "merlin", name: "", isPrivate: false });
  const created = await merlin.next("lobby");
  if (created.type !== "lobby") throw new Error("sem lobby");
  const join = async (username: string) => {
    const client = await connectTestClient(url, clients);
    sendMessage(client, { type: "joinRoom", username, code: created.lobby.code });
    await client.next("lobby");
    return client;
  };
  const morgana = await join("morgana");
  const arthur = await join("arthur");
  sendMessage(merlin, { type: "lobbyTeam", team: "azul" });
  sendMessage(morgana, { type: "lobbyTeam", team: "vermelho" });
  sendMessage(arthur, { type: "lobbyTeam", team: "azul" });
  sendMessage(merlin, { type: "startMatch" });
  await Promise.all([merlin, morgana, arthur].map((client) => client.next("view")));
  return { merlin, morgana, arthur };
}

const say = (client: TestClient, channel: string, text: string) => sendMessage(client, { type: "chat", channel, text });
const heard = async (client: TestClient) => {
  const message = await client.next("chat");
  return message.type === "chat" ? message.entry : undefined;
};

describe("be60 chat no servidor", () => {
  it("@spec:AC-552 mensagem para todos chega aos dois times com o nome e o time de quem escreveu", async () => {
    const { merlin, morgana, arthur } = await match();
    say(merlin, "todos", "  boa sorte  ");
    const entry = { from: "merlin", team: "azul", channel: "todos", text: "boa sorte" };
    for (const client of [merlin, morgana, arthur]) expect(await heard(client)).toEqual(entry);
  });

  it("@spec:AC-553 mensagem de equipe não chega ao adversário", async () => {
    const { merlin, morgana, arthur } = await match();
    say(merlin, "equipe", "vou na bandeira");
    say(merlin, "todos", "gg");
    expect(await heard(arthur)).toMatchObject({ channel: "equipe", text: "vou na bandeira" });
    expect(await heard(merlin)).toMatchObject({ channel: "equipe" });
    // A primeira que o adversário recebe já é a para todos: a de equipe nunca foi a ele.
    expect(await heard(morgana)).toMatchObject({ channel: "todos", text: "gg" });
  });

  it("@spec:AC-555 recusa mensagem em branco, grande demais ou de modo inválido", async () => {
    const { merlin, morgana } = await match();
    say(merlin, "todos", "   ");
    say(merlin, "todos", "a".repeat(121));
    say(merlin, "inimigos", "oi");
    say(merlin, "todos", "a".repeat(120));
    expect((await heard(morgana))?.text).toBe("a".repeat(120));
  });
});
