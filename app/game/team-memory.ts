import type { Cave } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Memória do mapa de cada time (o que aparece em penumbra fora da visão): cada
// célula que alguém do time já viu, do jeito que estava quando viu. É do time
// inteiro (o que o parceiro explorou, você também lembra) e o time inimigo não vê
// nada dela. Some com a caverna (partida nova = mapa novo = memória vazia).

type Memory = {
  cells: string[];
  // As linhas prontas para mandar (refeitas só quando algo novo entra) e a versão,
  // que sobe a cada mudança (a tela só recebe as linhas quando a versão muda).
  rows: string[] | null;
  version: number;
  // Última visão já guardada de cada jogador: a mesma visão não é relida.
  read: Map<string, string[]>;
};

const memories = new WeakMap<Cave, Map<Team, Memory>>();
// Versões únicas entre times e partidas: trocar de time ou de mapa nunca repete uma versão já enviada.
let lastVersion = 0;
const HIDDEN = " ";

function memoryOf(cave: Cave, team: Team): Memory {
  let teams = memories.get(cave);
  if (!teams) {
    teams = new Map();
    memories.set(cave, teams);
  }
  let memory = teams.get(team);
  if (!memory) {
    memory = { cells: Array<string>(cave.map.width * cave.map.height).fill(HIDDEN), rows: null, version: ++lastVersion, read: new Map() };
    teams.set(team, memory);
  }
  return memory;
}

// Junta a visão de um jogador à memória do time dele e devolve a memória inteira.
export function rememberForTeam(cave: Cave, team: Team, playerId: string, sightRows: string[]): { rows: string[]; version: number } {
  const memory = memoryOf(cave, team);
  if (memory.read.get(playerId) !== sightRows) {
    memory.read.set(playerId, sightRows);
    const { width } = cave.map;
    let changed = false;
    sightRows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const char = row[x];
        if (char === HIDDEN || memory.cells[y * width + x] === char) continue;
        memory.cells[y * width + x] = char;
        changed = true;
      }
    });
    if (changed) {
      memory.version = ++lastVersion;
      memory.rows = null;
    }
  }
  memory.rows ??= Array.from({ length: cave.map.height }, (_, y) => memory.cells.slice(y * cave.map.width, (y + 1) * cave.map.width).join(""));
  return { rows: memory.rows, version: memory.version };
}
