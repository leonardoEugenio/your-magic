import { startPinging } from "@/app/lib/net-stats";

// Conexão com o servidor do jogo que se refaz sozinha: se cair (o servidor
// reiniciou, o Wi-Fi piscou), tenta de novo a cada RECONNECT_MS, sem precisar
// recarregar a página. Mede o ping enquanto está aberta.
export const RECONNECT_MS = 1000;

type Handlers = {
  onOpen: () => void;
  onMessage: (event: MessageEvent) => void;
  onClose: () => void;
  // Cada conexão nova (quem envia mensagens guarda a atual).
  onSocket: (socket: WebSocket) => void;
};

// Liga e devolve a função que desliga de vez (sem tentar de novo).
export function connectSocket(url: string, handlers: Handlers): () => void {
  let disposed = false;
  let retry = 0;
  let stopPinging = () => {};
  let current: WebSocket | null = null;
  const connect = () => {
    const socket = (current = new WebSocket(url));
    handlers.onSocket(socket);
    socket.onopen = handlers.onOpen;
    socket.onmessage = handlers.onMessage;
    socket.onclose = () => {
      stopPinging();
      if (disposed) return;
      handlers.onClose();
      retry = window.setTimeout(connect, RECONNECT_MS);
    };
    stopPinging = startPinging(socket);
  };
  connect();
  return () => {
    disposed = true;
    window.clearTimeout(retry);
    stopPinging();
    current?.close();
  };
}

// Endereço do servidor de jogo. Com a página na Vercel o jogo roda em outro host
// (be36), apontado por NEXT_PUBLIC_GAME_SOCKET_URL (embutida no build). Sem ela,
// o mesmo host da página em /ws (ws, ou wss com https), como no `npm run dev`.
export function socketUrl(
  location: Pick<Location, "protocol" | "host"> = window.location,
  configured: string | undefined = process.env.NEXT_PUBLIC_GAME_SOCKET_URL,
): string {
  if (configured?.trim()) return configured.trim();
  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${location.host}/ws`;
}
