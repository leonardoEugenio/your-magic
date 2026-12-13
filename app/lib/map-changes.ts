import type { Explored } from "@/app/lib/explored";

// Quais células do mapa mudaram desde a última conferida, para a textura do mapa (map-chunks.ts) repintar
// só elas. Cada mudança vem com as células de cima e de baixo, cujas bordas dependem dela.

export function createMapChanges() {
  let lastSight: string[] | undefined;
  // Como cada célula da memória estava da última vez: nova ou mudada (be58) é conferida, mesmo longe da janela.
  const remembered = new Map<string, string>();
  let lastExplored: Explored | undefined;

  return {
    // Visão do mapa igual à última: nenhuma. Antes, toda célula à vista era conferida a cada view (o mapa
    // inteiro, com o "ver tudo" ligado).
    sight(sightRows: string[] | undefined): [number, number][] {
      const cells: [number, number][] = [];
      if (sightRows === lastSight) return cells;
      sightRows?.forEach((row, y) => {
        const before = lastSight?.[y];
        if (row === before) return;
        for (let x = 0; x < row.length; x++) {
          if (row[x] === before?.[x] || (row[x] === " " && before === undefined)) continue;
          cells.push([x, y - 1], [x, y], [x, y + 1]);
        }
      });
      lastSight = sightRows;
      return cells;
    },
    explored(explored: Explored): [number, number][] {
      const cells: [number, number][] = [];
      if (explored === lastExplored) return cells;
      lastExplored = explored;
      for (const [key, char] of explored) {
        if (remembered.get(key) === char) continue;
        remembered.set(key, char);
        const [x, y] = key.split(",").map(Number);
        cells.push([x, y - 1], [x, y], [x, y + 1]);
      }
      return cells;
    },
  };
}
