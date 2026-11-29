import type { Cave, CavePlayer } from "@/app/types/cave";

// A mineradora (be19) junta 1 de material industrial a cada 10 s, até 5.
export const MINER_INTERVAL_MS = 10_000;
export const MINER_CAPACITY = 5;

// Quem está numa das 4 células vizinhas da mineradora leva tudo o que ela
// juntou desde `since`, e ela volta a contar do zero. Chamada a cada passo.
// O relógio começa no primeiro passo de alguém (since 0 = agora).
// Devolve quanto material o jogador recebeu.
export function collectMiner(cave: Cave, player: CavePlayer, now: number): number {
  const miner = cave.miner;
  if (!miner) return 0;
  if (miner.since === 0) miner.since = now;

  const near = Math.abs(player.position.x - miner.position.x) + Math.abs(player.position.y - miner.position.y) === 1;
  if (!near) return 0;

  const amount = Math.min(MINER_CAPACITY, Math.floor((now - miner.since) / MINER_INTERVAL_MS));
  if (amount <= 0) return 0;
  player.industrial += amount;
  miner.since = now;
  return amount;
}
