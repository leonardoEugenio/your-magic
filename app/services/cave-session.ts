import { act, createCave, removePlayer, spawnPlayer, switchTeam } from "@/app/game/cave";
import { generateMap } from "@/app/game/map";
import { buildView } from "@/app/game/vision";
import type { Cave, Direction, PlayerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

export type CaveSessionOptions = {
  // Semente do mapa. Sem ela, usa MAP_SEED (ambiente) ou uma semente aleatória.
  seed?: number;
  // Relógio injetável para os testes (milissegundos).
  now?: () => number;
};

// A caverna atual e o ciclo de vida dos jogadores nela:
// entra ao escolher time, renasce ao trocar, sai ao desconectar,
// e o mapa é refeito quando o último jogador com time sai.
export type CaveSession = {
  enter(playerId: string, username: string, team: Team): void;
  leave(playerId: string): void;
  move(playerId: string, direction: Direction): boolean;
  viewFor(playerId: string): PlayerView | undefined;
  playerIds(): string[];
};

function seedFromEnvironment(): number | undefined {
  const seed = Number(process.env.MAP_SEED);
  return process.env.MAP_SEED && Number.isFinite(seed) ? seed : undefined;
}

export function createCaveSession(options: CaveSessionOptions = {}): CaveSession {
  const fixedSeed = options.seed ?? seedFromEnvironment();
  const now = options.now ?? Date.now;
  const newMap = () => generateMap(fixedSeed ?? Math.floor(Math.random() * 2 ** 32));
  let cave: Cave = createCave(newMap());

  return {
    enter(playerId, username, team) {
      const player = cave.players.get(playerId);
      if (!player) spawnPlayer(cave, playerId, username, team);
      else if (player.team !== team) switchTeam(cave, playerId, team);
    },

    leave(playerId) {
      if (!cave.players.has(playerId)) return;
      removePlayer(cave, playerId);
      if (cave.players.size === 0) cave = createCave(newMap());
    },

    // Devolve true se o mundo mudou (jogador andou ou quebrou uma parede).
    move(playerId, direction) {
      const result = act(cave, playerId, direction, now());
      return result === "moved" || result === "punched";
    },

    viewFor(playerId) {
      return cave.players.has(playerId) ? buildView(cave, playerId) : undefined;
    },

    playerIds() {
      return [...cave.players.keys()];
    },
  };
}
