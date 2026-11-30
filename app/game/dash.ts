import { breakArea } from "@/app/game/area";
import { cornerWall } from "@/app/game/corner";
import { emitSound } from "@/app/game/sound";
import { isBreakable } from "@/app/game/blocks";
import { directionForAngle } from "@/app/game/grid";
import { damagePlayer, playerDamageOf } from "@/app/game/health";
import { enemiesInBand } from "@/app/game/melee-target";
import { canStepTo, slide, snapStep } from "@/app/game/slide";
import { terrainAt } from "@/app/game/structures";
import type { Cave, CavePlayer, DashState, Position } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";

// Dash com duração (be22): o boneco desliza célula a célula pela velocidade do
// dash e a faixa ofensiva (`dashWidth` de largura) vai junto, ferindo quem
// estiver em qualquer ponto do caminho — não só no ponto final.

// Sem os campos na arma: o dash da be15/be17 (2 células, faixa de 1).
const DEFAULT_DASH_MS = 120;

// Velocidade do dash em células por segundo: a da arma, ou distância ÷ duração.
export function dashSpeedOf(weapon: Weapon): number {
  if (weapon.dashSpeed) return weapon.dashSpeed;
  return ((weapon.dash ?? 0) * 1000) / (weapon.dashMs ?? DEFAULT_DASH_MS);
}

// Passos do dash na direção `step`: na diagonal cada passo anda √2 células,
// então são menos passos para cobrir a mesma distância (5 → 4).
export function dashSteps(weapon: Weapon, step: Position): number {
  const distance = weapon.dash ?? 0;
  return step.x !== 0 && step.y !== 0 ? Math.round(distance / Math.SQRT2) : distance;
}

// Folga para o último passo, que cai exatamente no fim da duração (conta com frações).
const TIME_EPSILON = 1e-6;

// Começa o dash na direção da mira (8 direções). Quem chama confere o cooldown.
export function startDash(cave: Cave, player: CavePlayer, weapon: Weapon, angle: number, now: number): void {
  const step = snapStep(angle);
  player.facing = directionForAngle(angle);
  player.dashAngle = (Math.atan2(step.y, step.x) * 180) / Math.PI;
  player.dashFrom = { ...player.position };
  player.dashes += 1;
  emitSound(cave, "dash", player.exact);
  const cells = dashSteps(weapon, step);
  // Com `dashSpeed`, ela manda; senão os passos se espalham pela duração (reta ou diagonal).
  const stepMs = weapon.dashSpeed ? 1000 / weapon.dashSpeed : (weapon.dashMs ?? DEFAULT_DASH_MS) / Math.max(1, cells);
  player.dashing = {
    step,
    weapon,
    cellsLeft: cells,
    stepMs,
    nextStepAt: now + stepMs,
    until: now + (weapon.dashMs ?? DEFAULT_DASH_MS),
    hits: {},
    hitSomeone: false,
  };
  // A faixa já fere quem está colado no começo do caminho.
  sweep(cave, player, player.dashing);
  if (player.dashing.cellsLeft <= 0) finish(cave, player, player.dashing);
}

// Avança os dashes em andamento até `now`. Devolve true se algum boneco mudou.
export function stepDashes(cave: Cave, now: number): boolean {
  let changed = false;
  for (const player of cave.players.values()) {
    const dash = player.dashing;
    while (dash && player.dashing === dash && now >= dash.nextStepAt) {
      changed = true;
      dash.nextStepAt += dash.stepMs;
      advance(cave, player, dash, dash.nextStepAt - dash.stepMs);
    }
  }
  return changed;
}

function advance(cave: Cave, player: CavePlayer, dash: DashState, at: number): void {
  if (player.dead || at > dash.until + TIME_EPSILON) return finish(cave, player, dash);
  if (!canStepTo(cave, player.position, dash.step, true)) return finish(cave, player, dash);
  slide(cave, player, dash.step, 1, true);
  dash.cellsLeft -= 1;
  sweep(cave, player, dash);
  if (player.dashing === dash && dash.cellsLeft <= 0) finish(cave, player, dash);
}

// A faixa fere quem está nela (pela posição real, de um pouco atrás do boneco até
// além do próximo passo, com `dashWidth` de largura).
function sweep(cave: Cave, player: CavePlayer, dash: DashState): void {
  for (const enemy of enemiesInBand(cave, player, dash.step, dash.weapon.dashWidth ?? 1)) {
    if (player.dashing !== dash) return;
    hit(cave, player, dash, enemy);
  }
}

// Fere o inimigo (uma vez por dash, ou até `dashHitsPerEnemy`, um por passo),
// empurra para a frente do dash — o boneco o atravessa — e termina o dash ao
// chegar a `dashPierce`.
function hit(cave: Cave, player: CavePlayer, dash: DashState, enemy: CavePlayer): void {
  const taken = dash.hits[enemy.id] ?? 0;
  if (taken >= (dash.weapon.dashHitsPerEnemy ?? 1)) return;
  damagePlayer(cave, player, enemy, playerDamageOf(dash.weapon), { how: "weapon", weapon: dash.weapon.name });
  dash.hits[enemy.id] = taken + 1;
  dash.hitSomeone = true;
  if (!enemy.dead && dash.weapon.dashKnockback) slide(cave, enemy, dash.step, dash.weapon.dashKnockback);
  if (Object.keys(dash.hits).length >= (dash.weapon.dashPierce ?? Infinity)) finish(cave, player, dash);
}

// Fim do dash. Sem ninguém atingido, a parede da frente leva o golpe de sempre.
function finish(cave: Cave, player: CavePlayer, dash: DashState): void {
  if (player.dashing !== dash) return;
  player.dashing = undefined;
  if (dash.hitSomeone) return;
  const next = { x: player.position.x + dash.step.x, y: player.position.y + dash.step.y };
  // Na diagonal, quina fechada: bate na parede de lado, não no bloco escondido atrás dela.
  const ahead = cornerWall(cave, player.position, next, player.dashAngle ?? 0) ?? next;
  if (isBreakable(terrainAt(cave, ahead.x, ahead.y))) breakArea(cave, player, ahead, directionForAngle(player.dashAngle ?? 0), dash.weapon, true);
}
