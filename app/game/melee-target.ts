import { BODY_HALF } from "@/app/game/body";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";

// Acerto de golpe corpo a corpo e do dash pela posição REAL dos bonecos (não pela
// célula arredondada): o que se vê encostando na tela acerta. A folga cobre o
// atraso da rede e o desenho do boneco, que ocupa mais que o corpo.
export const HIT_SLACK = 0.2;

export type MeleeTarget = { enemy: CavePlayer; forward: number };

// Inimigo vivo, de outro time e no mesmo andar que `attacker`.
function isEnemy(attacker: CavePlayer, other: CavePlayer): boolean {
  return !other.dead && other.id !== attacker.id && other.team !== attacker.team && other.floor === attacker.floor;
}

// Inimigo mais perto na frente do golpe: a distância dele ao longo da mira (do
// centro de quem bate ao centro dele) vai até `range` + o corpo + a folga, e o desvio
// para o lado cabe no corpo dos dois (a mira não precisa estar no centro dele).
export function meleeTarget(cave: Cave, attacker: CavePlayer, angle: number, range: number): MeleeTarget | undefined {
  const radians = (angle * Math.PI) / 180;
  const ux = Math.cos(radians);
  const uy = Math.sin(radians);
  let best: MeleeTarget | undefined;
  for (const other of cave.players.values()) {
    if (!isEnemy(attacker, other)) continue;
    const dx = other.exact.x - attacker.exact.x;
    const dy = other.exact.y - attacker.exact.y;
    const forward = dx * ux + dy * uy;
    const side = Math.abs(-dx * uy + dy * ux);
    if (side > 2 * BODY_HALF + HIT_SLACK || forward < -BODY_HALF || forward > range + BODY_HALF + HIT_SLACK) continue;
    if (!best || forward < best.forward) best = { enemy: other, forward };
  }
  return best;
}

// Inimigos dentro da faixa do dash: de um pouco atrás até além do próximo passo,
// com `width` células de largura mais o corpo. `step` é a direção do dash.
export function enemiesInBand(cave: Cave, attacker: CavePlayer, step: Position, width: number): CavePlayer[] {
  const length = Math.hypot(step.x, step.y);
  const ux = step.x / length;
  const uy = step.y / length;
  const found: CavePlayer[] = [];
  for (const other of cave.players.values()) {
    if (!isEnemy(attacker, other)) continue;
    const dx = other.exact.x - attacker.exact.x;
    const dy = other.exact.y - attacker.exact.y;
    const forward = dx * ux + dy * uy;
    const side = Math.abs(-dx * uy + dy * ux);
    if (side <= width / 2 + BODY_HALF && forward >= -0.5 && forward <= 1 + BODY_HALF + HIT_SLACK) found.push(other);
  }
  return found;
}
