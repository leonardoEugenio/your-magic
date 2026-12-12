import { viewChar } from "@/app/game/blocks";
import type { Cave } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Memória do mapa de cada jogador (o que aparece em penumbra fora da visão): cada
// célula que ele mesmo já viu, do jeito que estava quando viu. Ninguém recebe o que
// outro jogador viu, e quem troca de time começa outra memória (be58). Some com a
// caverna (partida nova = mapa novo = memória vazia).

type Memory = {
  cells: string[];
  // As linhas prontas para mandar (refeitas só quando algo muda) e a versão,
  // que sobe a cada mudança (a tela só recebe as linhas quando a versão muda).
  rows: string[] | null;
  version: number;
  // Última visão já guardada: a mesma visão não é relida.
  read?: string[];
};

const memories = new WeakMap<Cave, Map<string, Memory>>();
// Versões únicas entre jogadores e partidas: trocar de time ou de mapa nunca repete uma versão já enviada.
let lastVersion = 0;
const HIDDEN = " ";

function memoriesOf(cave: Cave): Map<string, Memory> {
  let found = memories.get(cave);
  if (!found) {
    found = new Map();
    memories.set(cave, found);
  }
  return found;
}

function memoryOf(cave: Cave, team: Team, playerId: string): Memory {
  const all = memoriesOf(cave);
  const key = `${team}:${playerId}`;
  let memory = all.get(key);
  if (!memory) {
    memory = { cells: Array<string>(cave.map.width * cave.map.height).fill(HIDDEN), rows: null, version: ++lastVersion };
    all.set(key, memory);
  }
  return memory;
}

function markChanged(memory: Memory) {
  memory.version = ++lastVersion;
  memory.rows = null;
}

// Junta a visão atual à memória do jogador e devolve a memória inteira.
export function rememberForPlayer(cave: Cave, team: Team, playerId: string, sightRows: string[]): { rows: string[]; version: number } {
  const memory = memoryOf(cave, team, playerId);
  if (memory.read !== sightRows) {
    memory.read = sightRows;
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
    if (changed) markChanged(memory);
  }
  memory.rows ??= Array.from({ length: cave.map.height }, (_, y) => memory.cells.slice(y * cave.map.width, (y + 1) * cave.map.width).join(""));
  return { rows: memory.rows, version: memory.version };
}

// Células que o jogo refez para todos (reinício da rodada): quem já as conhecia passa a
// lembrar delas como estão agora. O que nunca foi visto continua desconhecido.
export function refreshMemories(cave: Cave, indexes: number[]): void {
  for (const memory of memoriesOf(cave).values()) {
    let changed = false;
    for (const index of indexes) {
      const char = viewChar(cave.map.cells[index]);
      if (memory.cells[index] === HIDDEN || memory.cells[index] === char) continue;
      memory.cells[index] = char;
      changed = true;
    }
    if (changed) markChanged(memory);
  }
}
