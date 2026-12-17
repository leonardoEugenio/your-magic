import { MOVE_STEP_MS, SPIN_SPEED, stepBody, TURBO_SPEED, type Solid } from "@/app/game/body";
import { isOpenGround } from "@/app/game/blocks";
import type { CellChar, PlayerView } from "@/app/types/cave";
import { isTowerCell, passes } from "@/app/types/structure";

// Previsão do próprio boneco (be15): ele anda na hora no navegador, com a
// mesma física do servidor (app/game/body.ts). Cada passo leva um número; a
// view diz até qual número o servidor processou e onde o boneco está. A
// previsão recomeça dali e refaz os passos ainda não confirmados — se o
// servidor discordou, a diferença é absorvida suavemente.

type Point = { x: number; y: number };
type PendingStep = { seq: number; dx: number; dy: number; speed: number };

export type SelfMotion = {
  ready: boolean;
  // Desenho: vai de `from` até `to` em MOVE_STEP_MS a partir de `since`.
  from: Point;
  to: Point;
  since: number;
  seq: number;
  pending: PendingStep[];
};

// Saltos maiores que isso (reapareceu, trocou de time) vão direto. O dash da
// Espada anda 3 células em 108 ms: com uma view a cada 50 ms, são uns
// 1,4 células por view (≈ 1,6 na diagonal, com 4 passos de √2): fica abaixo disso e desliza.
const SNAP_CELLS = 3;

export function createSelfMotion(): SelfMotion {
  return { ready: false, from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, since: 0, seq: 0, pending: [] };
}

// Onde desenhar o boneco agora (posição contínua no mapa).
export function selfPosition(motion: SelfMotion, now: number): Point {
  const t = Math.min(1, Math.max(0, (now - motion.since) / MOVE_STEP_MS));
  return { x: motion.from.x + (motion.to.x - motion.from.x) * t, y: motion.from.y + (motion.to.y - motion.from.y) * t };
}

// Células sólidas que o navegador conhece pela view (a janela em volta do
// boneco). Escondido conta como sólido: os vizinhos do boneco são sempre visíveis.
export function viewSolid(view: PlayerView): Solid {
  // No telhado (andar 1) só se anda dentro da área de alguma casa.
  if (view.selfFloor === 1) {
    const houses = view.houses ?? [];
    const towers = new Set((view.structures ?? []).filter((s) => isTowerCell(s.type)).map((s) => `${view.origin.x + s.x},${view.origin.y + s.y}`));
    return (x, y) => !(towers.has(`${x},${y}`) || houses.some((h) => x >= h.x && y >= h.y && x < h.x + h.size && y < h.y + h.size));
  }
  const built = new Map((view.structures ?? []).map((s) => [`${view.origin.x + s.x},${view.origin.y + s.y}`, s]));
  // be61: o balcão da estação de cura também barra.
  const stations = new Set((view.stations ?? []).map((s) => `${view.origin.x + s.x},${view.origin.y + s.y}`));
  return (x, y) => {
    if (stations.has(`${x},${y}`)) return true;
    const structure = built.get(`${x},${y}`);
    // Portão do próprio time deixa passar; o resto das construções bloqueia.
    if (structure) return !passes(structure.type, structure.team, view.team);
    return !isOpenGround(view.rows[y - view.origin.y]?.[x - view.origin.x] as CellChar | undefined);
  };
}

// Um passo previsto. Devolve o número do pedido a mandar ao servidor.
// Velocidade do passo: dobrada com o cheat de teste "turbo" (o servidor usa a mesma conta).
// Turbo (cheat de teste), a armadura vestida (be37) e o giro do machado (be46), como o servidor faz.
export const speedOf = (view: PlayerView) =>
  (view.cheats?.includes("turbo") ? TURBO_SPEED : 1) * (view.armorSpeed ?? 1) * (view.self.spinning ? SPIN_SPEED : 1);

// `speed`: 1, ou TURBO_SPEED com o cheat de teste (o servidor usa o mesmo).
export function predictStep(motion: SelfMotion, dx: number, dy: number, solid: Solid, now: number, speed = 1, vetoed: Solid = () => false): number {
  motion.seq += 1;
  if (!motion.ready) return motion.seq;
  motion.pending.push({ seq: motion.seq, dx, dy, speed });
  motion.from = selfPosition(motion, now);
  const next = stepBody(motion.to, dx, dy, solid, speed).at;
  // Pelos lados a escada da torre barra (o servidor faz o mesmo): o passo não acontece.
  motion.to = vetoed(next.x, next.y) ? motion.to : next;
  motion.since = now;
  return motion.seq;
}

// A view chegou: recomeça da posição do servidor e refaz o que ele ainda não viu.
export function reconcile(motion: SelfMotion, view: PlayerView, now: number): void {
  if (!view.selfAt) return;
  const solid = viewSolid(view);
  motion.pending = motion.pending.filter((step) => step.seq > (view.inputSeq ?? 0));
  let at: Point = { ...view.selfAt };
  for (const step of motion.pending) at = stepBody(at, step.dx, step.dy, solid, step.speed).at;

  const shown = selfPosition(motion, now);
  if (!motion.ready || Math.hypot(at.x - shown.x, at.y - shown.y) > SNAP_CELLS) {
    motion.ready = true;
    motion.pending = [];
    motion.from = { ...view.selfAt };
    motion.to = { ...view.selfAt };
    motion.since = now;
    return;
  }
  if (at.x === motion.to.x && at.y === motion.to.y) return;
  // Discordou: desliza de onde está até a posição corrigida.
  motion.from = shown;
  motion.to = at;
  motion.since = now;
}
