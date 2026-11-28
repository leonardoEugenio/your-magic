import { attack, createCave, cycleSlot, move, removePlayer, selectSlot, spawnPlayer, switchTeam } from "@/app/game/cave";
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
  attack(playerId: string): boolean;
  selectSlot(playerId: string, slot: number): boolean;
  cycleSlot(playerId: string, delta: 1 | -1): boolean;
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

    // Devolve true se algo visível mudou (o boneco andou ou, ao menos, virou).
    move(playerId, direction) {
      return move(cave, playerId, direction, now()) !== "unknown-player";
    },

    // Devolve true se o golpe saiu (no ar ou quebrando parede): o braço anima para quem vê.
    attack(playerId) {
      const result = attack(cave, playerId, now());
      return result === "broke" || result === "swung";
    },

    // Devolve true se a seleção mudou.
    selectSlot(playerId, slot) {
      return selectSlot(cave, playerId, slot);
    },

    cycleSlot(playerId, delta) {
      return cycleSlot(cave, playerId, delta);
    },

    viewFor(playerId) {
      return cave.players.has(playerId) ? buildView(cave, playerId) : undefined;
    },

    playerIds() {
      return [...cave.players.keys()];
    },
  };
}
