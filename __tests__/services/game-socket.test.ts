/**
 * @jest-environment node
 */
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { WebSocket } from "ws";
import { createGameServer, isOriginAllowed, parseAllowedOrigins } from "@/app/services/game-socket";
import { connectTestClient, sendMessage } from "@/test-utils/ws-client";

let server: Server;
let base: string;
const clients: WebSocket[] = [];

async function start(allowedOrigins: string[] = []) {
  server = createGameServer({ allowedOrigins });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  base = `localhost:${(server.address() as AddressInfo).port}`;
}

afterEach(async () => {
  // Fecha com aperto de mão (o servidor registra a saída antes de o teste acabar).
  await Promise.all(
    clients.splice(0).map(
      (socket) =>
        new Promise<void>((resolve) => {
          if (socket.readyState === WebSocket.CLOSED) return resolve();
          socket.on("close", () => resolve());
          socket.close();
        }),
    ),
  );
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => jest.spyOn(console, "log").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

// Resultado de uma tentativa de conexão: "aberta" ou o status HTTP da recusa.
function tryConnect(path: string, origin?: string): Promise<"aberta" | number> {
  return new Promise((resolve) => {
    const socket = new WebSocket(`ws://${base}${path}`, origin ? { origin } : {});
    clients.push(socket);
    socket.on("open", () => resolve("aberta"));
    socket.on("unexpected-response", (_req, res) => resolve(res.statusCode ?? 0));
    socket.on("error", () => resolve(0));
  });
}

describe("servidor do jogo sozinho", () => {
  it("@spec:AC-348 responde ok em /health e 404 no resto", async () => {
    await start();
    const health = await fetch(`http://${base}/health`);
    expect(health.status).toBe(200);
    expect(await health.text()).toBe("ok");
    expect((await fetch(`http://${base}/`)).status).toBe(404);
    expect((await fetch(`http://${base}/api/qualquer`)).status).toBe(404);
  });

  it("@spec:AC-349 jogador conecta em /ws e cria uma sala; outro caminho é recusado", async () => {
    await start();
    const client = await connectTestClient(`ws://${base}/ws`, clients);
    sendMessage(client, { type: "createRoom", username: "merlin", name: "Sala do Merlin", isPrivate: false });
    expect(await client.next("lobby")).toMatchObject({ type: "lobby" });
    expect(await tryConnect("/outro")).toBe(404);
  });

  it("@spec:AC-350 só páginas liberadas conectam; lista vazia libera todas", async () => {
    await start(parseAllowedOrigins("https://your-magic.vercel.app/, https://*.vercel.app"));
    expect(await tryConnect("/ws", "https://your-magic.vercel.app")).toBe("aberta");
    expect(await tryConnect("/ws", "https://your-magic-git-dev.vercel.app")).toBe("aberta");
    expect(await tryConnect("/ws", "https://malicioso.com")).toBe(403);
    expect(await tryConnect("/ws")).toBe(403);

    expect(isOriginAllowed("http://your-magic.vercel.app", ["https://*.vercel.app"])).toBe(false);
    expect(isOriginAllowed("https://vercel.app.malicioso.com", ["https://*.vercel.app"])).toBe(false);
    expect(isOriginAllowed("https://qualquer.com", [])).toBe(true);
    expect(isOriginAllowed(undefined, [])).toBe(true);
  });
});
