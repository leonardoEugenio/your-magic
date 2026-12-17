import { areaCells } from "@/app/game/area";
import { canBreakWith } from "@/app/game/blocks";
import { addExplosion } from "@/app/game/charge";
import { cellAt, setCell } from "@/app/game/grid";
import { damagePlayer } from "@/app/game/health";
import type { Cave, Position } from "@/app/types/cave";

// A mina terrestre (be19) explode com raio 2 e dano 100 em todos, de qualquer time.
export const MINE_RADIUS = 2;
const MINE_DAMAGE = 100;

// A mina em `position` acabou de ser quebrada: explode. Mata quem estiver até
// MINE_RADIUS células (inclusive quem a quebrou) e quebra de uma vez as
// paredes quebráveis do raio (o minério não: só a picareta o quebra), sem dar matéria a ninguém. Não há reação em
// cadeia: outra mina dentro do raio some sem explodir. Sem `now`, a hora da
// explosão é carimbada no próximo clearOldExplosions.
export function explodeMine(cave: Cave, position: Position, now?: number): void {
  for (const { x, y } of areaCells(position, MINE_RADIUS, "quadrado", "right")) {
    if (!canBreakWith(cellAt(cave.map, x, y), {})) continue;
    setCell(cave.map, y * cave.map.width + x, ".");
    cave.wallDamage.delete(y * cave.map.width + x);
  }
  addExplosion(cave, position, MINE_RADIUS, now);

  for (const target of [...cave.players.values()]) {
    // A mina explode no chão: quem está no telhado não é atingido.
    if (target.floor !== 0) continue;
    const distance = Math.max(Math.abs(target.position.x - position.x), Math.abs(target.position.y - position.y));
    // Sem atacante, damagePlayer fere qualquer um.
    if (distance <= MINE_RADIUS) damagePlayer(cave, undefined, target, MINE_DAMAGE, { how: "mine" });
  }
}
