import { readFileSync } from "node:fs";
import { monitorEventLoopDelay } from "node:perf_hooks";
import type { WebSocketServer } from "ws";

// Saúde do servidor do jogo no log (para achar a causa de ping alto em produção).
// A cada intervalo, com alguém conectado, escreve uma linha:
//   loop  — atraso do loop do Node (p99 e máximo): alto = servidor engasgado
//   cpu   — quanto de um núcleo o processo usou
//   steal — tempo em que a máquina quis rodar e o host não deixou (limite de CPU do Fly)
//   fila  — maior fila de saída de um socket: alta = a rede do jogador não dá conta
export const HEALTH_LOG_MS = 10_000;

// Tempo de CPU roubado pelo host, de /proc/stat (só Linux; fora dele fica null).
function readSteal(): { steal: number; total: number } | null {
  try {
    const fields = readFileSync("/proc/stat", "utf8").split("\n")[0].trim().split(/\s+/).slice(1).map(Number);
    return { steal: fields[7] ?? 0, total: fields.reduce((sum, value) => sum + value, 0) };
  } catch {
    return null;
  }
}

export function logServerHealth(wss: WebSocketServer, intervalMs = HEALTH_LOG_MS): () => void {
  const loop = monitorEventLoopDelay({ resolution: 10 });
  loop.enable();
  let lastCpu = process.cpuUsage();
  let lastAt = performance.now();
  let lastSteal = readSteal();

  const timer = setInterval(() => {
    const cpu = process.cpuUsage(lastCpu);
    const now = performance.now();
    const steal = readSteal();
    const cpuPercent = ((cpu.user + cpu.system) / 1000 / (now - lastAt)) * 100;
    const stealPercent = steal && lastSteal && steal.total > lastSteal.total ? ((steal.steal - lastSteal.steal) / (steal.total - lastSteal.total)) * 100 : null;
    const queue = Math.max(0, ...[...wss.clients].map((socket) => socket.bufferedAmount));
    const players = wss.clients.size;

    if (players > 0) {
      const ms = (ns: number) => (ns / 1e6).toFixed(0);
      console.log(
        `[saude] jogadores=${players} loop p99=${ms(loop.percentile(99))}ms max=${ms(loop.max)}ms cpu=${cpuPercent.toFixed(0)}%` +
          ` steal=${stealPercent === null ? "?" : stealPercent.toFixed(0) + "%"} fila=${(queue / 1024).toFixed(0)}KB` +
          ` memoria=${(process.memoryUsage().rss / 1024 / 1024).toFixed(0)}MB`,
      );
    }
    loop.reset();
    lastCpu = process.cpuUsage();
    lastAt = now;
    lastSteal = steal;
  }, intervalMs);
  timer.unref();

  return () => {
    clearInterval(timer);
    loop.disable();
  };
}
