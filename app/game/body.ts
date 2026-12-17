import type { Direction, Position } from "@/app/types/cave";

// Movimento livre do boneco: posição contínua em células (o inteiro é o
// centro da célula — x = 3 é o meio da célula 3), corpo quadrado de
// 2 × BODY_HALF e colisão com as células sólidas, deslizando pelas paredes.
// Função pura: o servidor decide com ela e o navegador prevê com ela,
// passo a passo, do mesmo jeito.

// Um passo = MOVE_STEP_MS de movimento. O navegador manda um pedido de passo
// a cada MOVE_STEP_MS enquanto a tecla está segurada.
export const MOVE_STEP_MS = 50;
// 5 células por segundo (metade do ritmo antigo, de 10).
export const CELLS_PER_SECOND = 5;
// Cheat de teste "velocidade dobrada".
export const TURBO_SPEED = 2;
// be46: girando o machado, o boneco anda 50% mais rápido (servidor e previsão da tela).
export const SPIN_SPEED = 1.5;
export const STEP_DISTANCE = (CELLS_PER_SECOND * MOVE_STEP_MS) / 1000;
export const BODY_HALF = 0.3;
// Desalinhamento máximo que o "ajuste de corredor" corrige: encostar de leve
// na quina de um corredor de 1 célula escorrega para dentro dele.
const LANE_ASSIST = 0.45;
const EPSILON = 1e-6;

export type Solid = (x: number, y: number) => boolean;
export type Push = { cell: Position; direction: Direction; offset: number };
export type BodyStep = { at: { x: number; y: number }; push: Push | null };

const cellIndex = (value: number) => Math.round(value);
// Direção de cada eixo: [negativa, positiva].
const AXIS_DIRECTION: Record<"x" | "y", [Direction, Direction]> = { x: ["left", "right"], y: ["up", "down"] };
const sideOf = (value: number, [negative, positive]: [Direction, Direction]): Direction | null => {
  if (value === 0) return null;
  return value > 0 ? positive : negative;
};

// Corpo em (x, y) encosta em alguma célula sólida?
export function overlaps(x: number, y: number, solid: Solid): boolean {
  for (let cy = cellIndex(y - BODY_HALF + EPSILON); cy <= cellIndex(y + BODY_HALF - EPSILON); cy++) {
    for (let cx = cellIndex(x - BODY_HALF + EPSILON); cx <= cellIndex(x + BODY_HALF - EPSILON); cx++) {
      if (solid(cx, cy)) return true;
    }
  }
  return false;
}

// Move num eixo só. Bloqueado: encosta na parede e diz qual célula empurra.
function moveAxis(at: { x: number; y: number }, axis: "x" | "y", delta: number, solid: Solid): Push | null {
  if (delta === 0) return null;
  const other = axis === "x" ? "y" : "x";
  const next = { ...at, [axis]: at[axis] + delta };
  if (!overlaps(next.x, next.y, solid)) {
    at[axis] = next[axis];
    return null;
  }
  const sign = Math.sign(delta);
  const lane = cellIndex(at[other]);
  const ahead = cellIndex(at[axis]) + sign;
  const aheadCell = axis === "x" ? { x: ahead, y: lane } : { x: lane, y: ahead };
  const offset = at[other] - lane;

  // Ajuste de corredor: a célula à frente na faixa está livre e só a quina
  // atrapalha — escorrega para o centro da faixa em vez de travar.
  if (!solid(aheadCell.x, aheadCell.y) && Math.abs(offset) <= LANE_ASSIST) {
    const slide = -Math.sign(offset) * Math.min(Math.abs(offset), Math.abs(delta));
    const slid = { ...at, [other]: at[other] + slide };
    if (slide !== 0 && !overlaps(slid.x, slid.y, solid)) at[other] = slid[other];
  }

  // Encosta na face da célula à frente (o mais perto que der sem entrar).
  const face = ahead - sign * 0.5 - sign * BODY_HALF;
  const touching = { ...at, [axis]: sign > 0 ? Math.min(next[axis], face) : Math.max(next[axis], face) };
  if (!overlaps(touching.x, touching.y, solid)) at[axis] = touching[axis];

  return { cell: aheadCell, direction: AXIS_DIRECTION[axis][sign > 0 ? 1 : 0], offset: Math.abs(offset) };
}

// Um passo na direção (dx, dy) ∈ {-1, 0, 1}²; na diagonal a velocidade é a mesma.
// `speed` multiplica o passo (cheat de teste: TURBO_SPEED).
export function stepBody(from: { x: number; y: number }, dx: number, dy: number, solid: Solid, speed = 1): BodyStep {
  const length = Math.hypot(dx, dy) || 1;
  const at = { ...from };
  const pushX = moveAxis(at, "x", (dx / length) * STEP_DISTANCE * speed, solid);
  const pushY = moveAxis(at, "y", (dy / length) * STEP_DISTANCE * speed, solid);
  // Contra uma quina (os dois eixos travados): vale o lado em que está mais alinhado.
  let push = pushX ?? pushY;
  if (pushX && pushY) push = pushX.offset <= pushY.offset ? pushX : pushY;
  return { at, push };
}

// Direção para onde o boneco fica virado andando em (dx, dy): na diagonal,
// mantém a atual se ela for uma das duas; senão, a horizontal.
export function facingFor(dx: number, dy: number, current: Direction): Direction {
  const horizontal = sideOf(dx, AXIS_DIRECTION.x);
  const vertical = sideOf(dy, AXIS_DIRECTION.y);
  if (horizontal && vertical) return current === horizontal || current === vertical ? current : horizontal;
  return horizontal ?? vertical ?? current;
}
