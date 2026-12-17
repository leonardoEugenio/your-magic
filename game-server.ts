import { createGameServer, HEALTH_PATH, parseAllowedOrigins, ROOM_SOCKET_PATH } from "./app/services/game-socket";

// Só o servidor do jogo, sem o Next (be36): as páginas ficam na Vercel e apontam
// para cá com NEXT_PUBLIC_GAME_SOCKET_URL. Roda com `npm run start:game`.
const port = parseInt(process.env.PORT || "3001", 10);
const allowedOrigins = parseAllowedOrigins(process.env.GAME_ALLOWED_ORIGINS);

if (allowedOrigins.length === 0) {
  console.warn("[jogo] GAME_ALLOWED_ORIGINS vazia: qualquer página pode conectar. Preencha com o endereço da Vercel.");
}

createGameServer({ allowedOrigins, logHealth: true }).listen(port, () => {
  console.log(`> Servidor do jogo na porta ${port}: WebSocket em ${ROOM_SOCKET_PATH}, saúde em ${HEALTH_PATH}`);
  if (allowedOrigins.length) console.log(`> Origens liberadas: ${allowedOrigins.join(", ")}`);
});
