import { createServer } from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { attachRoomSocket } from "./app/services/room-socket";

const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";
const ROOM_SOCKET_PATH = "/ws";

async function main() {
  const app = next({ dev, port });
  const handleRequest = app.getRequestHandler();
  await app.prepare();
  const handleNextUpgrade = app.getUpgradeHandler();

  const server = createServer((req, res) => handleRequest(req, res));
  // Mensagens comprimidas (permessage-deflate): views seguidas são quase iguais e,
  // com o dicionário mantido entre elas, viram poucos bytes na rede (Hamachi, Wi-Fi).
  const wss = new WebSocketServer({ noServer: true, perMessageDeflate: { threshold: 256 } });
  attachRoomSocket(wss);

  server.on("upgrade", (req, socket, head) => {
    if (req.url !== ROOM_SOCKET_PATH) return handleNextUpgrade(req, socket, head);
    const from = req.socket.remoteAddress;
    wss.handleUpgrade(req, socket, head, (ws) => {
      // Uma linha por jogador que conecta ou sai (ajuda a achar quem não consegue entrar).
      console.log(`[jogo] conectou ${from}`);
      ws.on("close", () => console.log(`[jogo] saiu ${from}`));
      wss.emit("connection", ws, req);
    });
  });

  server.listen(port, () => {
    console.log(`> Your Magic em http://localhost:${port} (${dev ? "dev" : "produção"})`);
  });
}

main();
