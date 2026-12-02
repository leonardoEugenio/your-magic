import { MAX_HEALTH, type Cave, type CavePlayer, type House, type Position } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// be47: espantalho de teste ao lado de cada casa. É um "jogador" parado, marcado
// com `dummy`, do time ADVERSÁRIO ao da casa: assim quem nasce ali bate nele com
// qualquer arma, pelas mesmas regras de acertar um inimigo. Morto, volta sozinho.

// Tempo morto (piscando vermelho) antes de voltar com a vida cheia.
export const DUMMY_REVIVE_MS = 2000;

const rival = (team: Team): Team => (team === "vermelho" ? "azul" : "vermelho");

export const isDummy = (player: CavePlayer): boolean => player.dummy !== undefined;

// Só os jogadores de verdade (placar, fim da partida, sala vazia).
export const realPlayers = (cave: Cave): CavePlayer[] => [...cave.players.values()].filter((player) => !isDummy(player));

// No quintal, 2 células para fora da porta e 2 acima dela (não tapa a passagem).
export function dummySpot(house: House, width: number): Position {
  const toCenter = house.door.x < width / 2 ? 1 : -1;
  return { x: house.door.x + 2 * toCenter, y: house.door.y - 2 };
}

// Os espantalhos a criar (um por casa): quem, de que time e onde fica. A caverna os cria
// com spawnPlayer (app/game/cave.ts) e os prende no lugar com `pinDummy`.
export function dummiesFor(cave: Cave): { id: string; username: string; team: Team; home: Position }[] {
  return cave.houses.map((house) => {
    const home = dummySpot(house, cave.map.width);
    cave.map.cells[home.y * cave.map.width + home.x] = ".";
    return { id: `espantalho-${house.team}`, username: `Espantalho ${house.team}`, team: rival(house.team), home };
  });
}

// Marca o jogador como espantalho e o põe no lugar dele.
export function pinDummy(player: CavePlayer, home: Position): void {
  player.dummy = { home: { ...home } };
  player.position = { ...home };
  player.exact = { ...home };
}

// Volta os espantalhos mortos há DUMMY_REVIVE_MS: vida cheia, no lugar deles. Devolve true se algum voltou.
export function stepDummies(cave: Cave, now: number): boolean {
  let changed = false;
  for (const player of cave.players.values()) {
    if (!player.dummy || !player.dead || now < player.dead.until) continue;
    player.dead = undefined;
    player.health = MAX_HEALTH;
    player.position = { ...player.dummy.home };
    player.exact = { ...player.dummy.home };
    changed = true;
  }
  return changed;
}
