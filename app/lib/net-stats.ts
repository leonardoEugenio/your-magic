// Ping até o servidor (só para mostrar na tela): o navegador manda um "ping"
// com a hora a cada PING_INTERVAL_MS, o servidor devolve na hora, e a
// diferença é o tempo de ida e volta. Mostra a média das últimas medições.

export const PING_INTERVAL_MS = 2000;
const SAMPLES = 3;

let samples: number[] = [];
const listeners = new Set<() => void>();

export function startPinging(socket: WebSocket): () => void {
  const ping = () => {
    // be44: junto vai o ping já medido, para a tabela de jogadores dos outros.
    const last = currentPing();
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "ping", t: performance.now(), ...(last !== null && { last }) }));
  };
  // A resposta é reconhecida pelo começo do texto, sem ler a mensagem toda
  // (as views chegam muitas vezes por segundo).
  const onMessage = (event: MessageEvent) => {
    if (typeof event.data === "string" && event.data.startsWith('{"type":"pong"')) recordPong(JSON.parse(event.data).t);
  };
  const timer = setInterval(ping, PING_INTERVAL_MS);
  socket.addEventListener("open", ping);
  socket.addEventListener("message", onMessage);
  return () => {
    clearInterval(timer);
    socket.removeEventListener("message", onMessage);
  };
}

function recordPong(sentAt: number): void {
  samples = [...samples, performance.now() - sentAt].slice(-SAMPLES);
  listeners.forEach((listener) => listener());
}

// Ping em ms (arredondado), ou null antes da primeira medição.
export function currentPing(): number | null {
  if (samples.length === 0) return null;
  return Math.round(samples.reduce((sum, value) => sum + value, 0) / samples.length);
}

export function subscribePing(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
