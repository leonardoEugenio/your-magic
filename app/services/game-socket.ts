import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { Duplex } from "node:stream";
import { WebSocketServer } from "ws";
import { attachRoomSocket } from "@/app/services/room-socket";
import { logServerHealth } from "@/app/services/server-health";

// Entrada do servidor do jogo (be36): o WebSocket das salas em /ws, usado tanto pelo
// `server.ts` (dev: Next + jogo num processo só) quanto pelo `game-server.ts` (só o
// jogo, num host com processo ligado enquanto as páginas ficam na Vercel).

export const ROOM_SOCKET_PATH = "/ws";
export const HEALTH_PATH = "/health";

// logHealth: escreve a saúde do servidor no log (só no servidor de produção, game-server.ts).
type Options = { allowedOrigins?: string[]; logHealth?: boolean };

// GAME_ALLOWED_ORIGINS: "https://a.vercel.app, https://*.vercel.app" → lista limpa.
export function parseAllowedOrigins(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

// Lista vazia libera qualquer origem (ASM-238). `*.` vale para qualquer subdomínio
// (as prévias da Vercel mudam de endereço a cada deploy).
export function isOriginAllowed(origin: string | undefined, allowed: string[]): boolean {
  if (allowed.length === 0) return true;
  if (!origin) return false;
  return allowed.some((pattern) => {
    const wildcard = pattern.indexOf("://*.");
    if (wildcard < 0) return origin === pattern;
    const scheme = pattern.slice(0, wildcard + 3);
    const suffix = pattern.slice(wildcard + 4); // ".vercel.app"
    return origin.startsWith(scheme) && origin.endsWith(suffix) && origin.length > scheme.length + suffix.length;
  });
}

const pathOf = (url: string | undefined) => (url ?? "").split("?")[0];

function refuse(socket: Duplex, status: string) {
  socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
  socket.destroy();
}

export function createGameSocket({ allowedOrigins = [], logHealth = false }: Options = {}) {
  // Mensagens comprimidas (permessage-deflate): views seguidas são quase iguais e,
  // com o dicionário mantido entre elas, viram poucos bytes na rede (Hamachi, Wi-Fi).
  const wss = new WebSocketServer({ noServer: true, perMessageDeflate: { threshold: 256 } });
  attachRoomSocket(wss);
  const stopHealth = logHealth ? logServerHealth(wss) : () => {};

  // Devolve false quando o pedido não é do jogo (o Next cuida dele no dev).
  function handleUpgrade(req: IncomingMessage, socket: Duplex, head: Buffer): boolean {
    if (pathOf(req.url) !== ROOM_SOCKET_PATH) return false;
    if (!isOriginAllowed(req.headers.origin, allowedOrigins)) {
      console.log(`[jogo] origem recusada: ${req.headers.origin ?? "(sem origem)"}`);
      refuse(socket, "403 Forbidden");
      return true;
    }
    // Atrás de um proxy (Caddy na VPS) o IP de verdade vem no X-Forwarded-For.
    const from = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress);
    wss.handleUpgrade(req, socket, head, (ws) => {
      // Uma linha por jogador que conecta ou sai (ajuda a achar quem não consegue entrar).
      console.log(`[jogo] conectou ${from}`);
      ws.on("close", () => console.log(`[jogo] saiu ${from}`));
      wss.emit("connection", ws, req);
    });
    return true;
  }

  return {
    handleUpgrade,
    close: () => {
      stopHealth();
      wss.close();
    },
  };
}

// O host checa se o processo está de pé em /health; o resto do HTTP não existe aqui.
function answerHttp(req: IncomingMessage, res: ServerResponse) {
  const healthy = req.method === "GET" && pathOf(req.url) === HEALTH_PATH;
  res.writeHead(healthy ? 200 : 404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(healthy ? "ok" : "não encontrado");
}

// Servidor do jogo sozinho, sem o Next (game-server.ts).
export function createGameServer(options: Options = {}): Server {
  const game = createGameSocket(options);
  const server = createServer(answerHttp);
  server.on("upgrade", (req, socket, head) => {
    if (!game.handleUpgrade(req, socket, head)) refuse(socket, "404 Not Found");
  });
  server.on("close", game.close);
  return server;
}
