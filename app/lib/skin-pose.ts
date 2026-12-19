// Braço e mão das skins novas (porte de Arm.luau e HandPose.luau do jogo no Roblox). Regra pura, sem tela:
// o corpo da skin vem SEM braço e o jogo desenha um tubo contínuo do ombro ao punho. Medidas em pixels.

export type Solved = { elbowX: number; elbowY: number; handX: number; handY: number; stretch: number };

// Folga para o braço nunca ficar 100% esticado nem dobrado de vez (evita divisão por zero e tremida).
const SLACK = 0.001;

// Dado o ombro e onde a mão quer ir, acha o cotovelo (duas peças, "IK"). Se a mão pedir mais longe do que o braço
// alcança, o braço ESTICA até `maxReach`; além disso a mão é puxada de volta, então nunca se solta do braço.
// `outward`: -1 ou 1, o lado do corpo onde o braço está (o cotovelo dobra para baixo e, se der empate, para fora).
export function solveArm(shoulderX: number, shoulderY: number, wantX: number, wantY: number, upper: number, fore: number, outward: number, maxReach?: number): Solved {
  const dx = wantX - shoulderX;
  const dy = wantY - shoulderY;
  const distance = Math.hypot(dx, dy);
  // Mão em cima do ombro: sem direção, usa "para baixo".
  const [ux, uy] = distance >= 1e-6 ? [dx / distance, dy / distance] : [0, 1];
  const natural = upper + fore - SLACK;
  const clamped = Math.min(Math.max(distance, Math.abs(upper - fore) + SLACK), Math.max(natural, maxReach ?? natural));
  const handX = shoulderX + ux * clamped;
  const handY = shoulderY + uy * clamped;
  if (clamped > natural) {
    // Esticado: braço reto, as duas partes crescem na mesma proporção.
    const scale = clamped / natural;
    return { elbowX: shoulderX + ux * upper * scale, elbowY: shoulderY + uy * upper * scale, handX, handY, stretch: scale };
  }
  // Triângulo ombro–cotovelo–mão: `along` é quanto o cotovelo avança na linha ombro–mão, `height`, o quanto sai dela.
  const along = (upper * upper - fore * fore + clamped * clamped) / (2 * clamped);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  // Dois lados possíveis para o cotovelo: escolhe o de baixo (ou o de fora, se a linha for quase vertical).
  let [px, py] = [-uy, ux];
  if (Math.abs(py) < 0.2) {
    if (px * outward < 0) [px, py] = [-px, -py];
  } else if (py < 0) {
    [px, py] = [-px, -py];
  }
  return { elbowX: shoulderX + ux * along + px * height, elbowY: shoulderY + uy * along + py * height, handX, handY, stretch: 1 };
}

// Pontos da curva suave do braço (ombro → cotovelo → mão): uma curva quadrática que passa pelo cotovelo.
export function armCurve(shoulderX: number, shoulderY: number, solved: Solved, segments: number): [number, number][] {
  const controlX = 2 * solved.elbowX - (shoulderX + solved.handX) / 2;
  const controlY = 2 * solved.elbowY - (shoulderY + solved.handY) / 2;
  const points: [number, number][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const [a, b, c] = [(1 - t) * (1 - t), 2 * (1 - t) * t, t * t];
    points.push([a * shoulderX + b * controlX + c * solved.handX, a * shoulderY + b * controlY + c * solved.handY]);
  }
  return points;
}

// Parado: a mão se move de leve, de forma contínua, num ciclo de 1,6 s (como respirar). `ms` é o relógio.
const IDLE_PERIOD_MS = 1600;

// Balanço de repouso (dx, dy) entre -1 e 1 pixel. `phase` (0..1) desencontra um boneco do outro.
export function idleSway(ms: number, phase = 0): { x: number; y: number } {
  const turn = (ms / IDLE_PERIOD_MS + phase) * 2 * Math.PI;
  return { x: 0.6 * Math.sin(turn + 1.3), y: Math.sin(turn) };
}

// Soco em fases: primeiro RECOLHE a mão para perto do peito, depois ESTICA o braço na mira, segura um instante e volta.
const COCK_END = 0.22;
const EXTEND_END = 0.5;
const HOLD_END = 0.62;
// Onde fica a mão recolhida, em relação ao ombro: um pouco para trás da mira e um pouco abaixo (peito).
const COCK_BACK = 2.5;
const COCK_DROP = 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Posição da mão no soco no instante `u` (0 a 1). O braço inteiro vai até `hit` (onde o golpe acerta), passa um tiquinho
// (excesso, como um soco de verdade) e volta ao repouso.
export function punchHand(shoulder: { x: number; y: number }, rest: { x: number; y: number }, hit: { x: number; y: number }, aimDegrees: number, uRaw: number): { x: number; y: number } {
  const radians = (aimDegrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  const cock = { x: shoulder.x - cos * COCK_BACK, y: shoulder.y - sin * COCK_BACK + COCK_DROP };
  const u = Math.min(1, Math.max(0, uRaw));
  if (u < COCK_END) {
    const t = 1 - (1 - u / COCK_END) ** 2;
    return { x: lerp(rest.x, cock.x, t), y: lerp(rest.y, cock.y, t) };
  }
  if (u < EXTEND_END) {
    const t = ((u - COCK_END) / (EXTEND_END - COCK_END)) ** 2;
    return { x: lerp(cock.x, hit.x, t), y: lerp(cock.y, hit.y, t) };
  }
  if (u < HOLD_END) {
    // Excesso: passa 6% do ponto do golpe e assenta.
    const over = 0.06 * Math.sin((Math.PI * (u - EXTEND_END)) / (HOLD_END - EXTEND_END));
    return { x: hit.x + (hit.x - shoulder.x) * over, y: hit.y + (hit.y - shoulder.y) * over };
  }
  const t = 1 - (1 - (u - HOLD_END) / (1 - HOLD_END)) ** 2;
  return { x: lerp(hit.x, rest.x, t), y: lerp(hit.y, rest.y, t) };
}
