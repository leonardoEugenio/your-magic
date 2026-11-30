import { BODY_HALF } from "@/app/game/body";
import type { Cave } from "@/app/types/cave";

// A escada da Torre de Vigia só se pega "de frente": pelo bloco de trás da entrada, na
// linha da torre. Pelos lados ela é uma parede: o corpo é barrado. Contas puras, que o
// servidor e a previsão do navegador usam do mesmo jeito.

type Point = { x: number; y: number };
export type TowerPair = { entrance: Point; platform: Point };

// Quanto o centro do corpo pode se afastar da linha da torre ao entrar na escada.
export const ENTRANCE_ALIGN = 0.45;

// O corpo em (x, y) entra na escada de lado? (Encosta numa entrada sem estar alinhado com a torre.)
export function entranceBlocks(pairs: readonly TowerPair[], x: number, y: number): boolean {
  for (const { entrance, platform } of pairs) {
    const touches = Math.abs(x - entrance.x) < 0.5 + BODY_HALF - 1e-6 && Math.abs(y - entrance.y) < 0.5 + BODY_HALF - 1e-6;
    if (!touches) continue;
    const ux = platform.x - entrance.x;
    const uy = platform.y - entrance.y;
    const across = Math.abs((x - entrance.x) * uy - (y - entrance.y) * ux);
    if (across > ENTRANCE_ALIGN) return true;
  }
  return false;
}

// Os pares entrada + plataforma de todas as torres da caverna (para o servidor).
export function towerPairsOf(cave: Cave): TowerPair[] {
  const pairs: TowerPair[] = [];
  const at = (index: number) => ({ x: index % cave.map.width, y: Math.floor(index / cave.map.width) });
  for (const [index, structure] of cave.structures) {
    if (structure.type === "torre_entrada" && structure.mate !== undefined) pairs.push({ entrance: at(index), platform: at(structure.mate) });
  }
  return pairs;
}

// Dentro da escada (só se chega aqui de frente), o corpo é puxado para a linha da torre: assim
// um pouco de desalinho ao chegar não impede de subir.
export function alignToTower(cave: Cave, exact: Point, position: Point): void {
  for (const { entrance, platform } of towerPairsOf(cave)) {
    if (entrance.x !== position.x || entrance.y !== position.y) continue;
    if (platform.x !== entrance.x) exact.y = entrance.y;
    else exact.x = entrance.x;
  }
}
