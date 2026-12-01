import { createServer } from "node:http";
import next from "next";
import { createGameSocket, parseAllowedOrigins } from "./app/services/game-socket";

// Next + jogo num processo só (npm run dev, Hamachi, túnel). Para a Vercel, o jogo
// roda sozinho em game-server.ts (be36).
const port = parseInt(process.env.PORT || "3000", 10);
const dev = process.env.NODE_ENV !== "production";

async function main() {
  const app = next({ dev, port });
  const handleRequest = app.getRequestHandler();
  await app.prepare();
  const handleNextUpgrade = app.getUpgradeHandler();

  const server = createServer((req, res) => handleRequest(req, res));
  const game = createGameSocket({ allowedOrigins: parseAllowedOrigins(process.env.GAME_ALLOWED_ORIGINS) });

  server.on("upgrade", (req, socket, head) => {
    if (!game.handleUpgrade(req, socket, head)) handleNextUpgrade(req, socket, head);
  });

  server.listen(port, () => {
    console.log(`> Your Magic em http://localhost:${port} (${dev ? "dev" : "produção"})`);
  });
}

main();
