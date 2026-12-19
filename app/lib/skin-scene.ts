import type { Frames } from "@/app/lib/pixi-textures";
import { armCurve, type Solved } from "@/app/lib/skin-pose";
import { SKIN_SCALE, type ArmArt, type Dir8, type PadArt, type Point } from "@/app/lib/skin-art";
import type { Sheet } from "@/app/lib/sprites";

// As peças que só as skins novas têm (porte do desenho do braço, da ombreira e das partículas do jogo no Roblox):
// o braço é um tubo de bolinhas ao longo de uma curva ombro → cotovelo → punho, com o contorno numa camada por baixo.
// Tudo em pixels do mundo, a partir dos pés do boneco.

type Pixi = typeof import("pixi.js");
type Graphics = InstanceType<Pixi["Graphics"]>;
type Sprite = InstanceType<Pixi["Sprite"]>;

const FIST_PX = 4;
const PARTICLE_SLOTS = 6;
const PARTICLE_CYCLE_S = 1.2;
const PAD_FOLLOW = 0.25;
const PAD_MAX = 2;

export type SkinParts = { arms: Graphics; pads: Sprite[]; sparks: Sprite[] };

export function createSkinParts(PIXI: Pixi): SkinParts {
  const arms = new PIXI.Graphics();
  const pads = [new PIXI.Sprite(), new PIXI.Sprite()];
  for (const pad of pads) pad.anchor.set(0.5, 1);
  const sparks = Array.from({ length: PARTICLE_SLOTS }, () => new PIXI.Sprite());
  for (const spark of sparks) {
    spark.anchor.set(0.5);
    spark.zIndex = 3;
  }
  const parts = { arms, pads, sparks };
  hideSkinParts(parts);
  return parts;
}

export function hideSkinParts({ arms, pads, sparks }: SkinParts): void {
  arms.visible = false;
  for (const sprite of [...pads, ...sparks]) sprite.visible = false;
}

export type DrawnArm = { shoulderX: number; shoulderY: number; solved: Solved };

// Desenha os braços (o da arma e a outra mão): primeiro o contorno de todos, depois o preenchimento de todos, para o
// contorno de um nunca cobrir a cor do outro.
export function drawArms(graphics: Graphics, arm: ArmArt, drawn: DrawnArm[]): void {
  graphics.clear();
  const radius = (SKIN_SCALE * arm.width) / 2;
  const grow = SKIN_SCALE;
  const lines = drawn.map(({ shoulderX, shoulderY, solved }) => {
    const length = Math.hypot(solved.handX - shoulderX, solved.handY - shoulderY) / SKIN_SCALE;
    // Uma bolinha a cada ~metade da espessura (se sobrepõem); o braço esticado, bem reto, usa espaçamento maior.
    const spacing = arm.width * (solved.stretch > 1 ? 0.8 : 0.5);
    const count = Math.max(5, Math.ceil(length / spacing));
    return { count, points: armCurve(shoulderX, shoulderY, solved, count), solved };
  });
  for (const layer of [1, 2]) {
    for (const { count, points, solved } of lines) {
      for (let index = 1; index <= count; index++) {
        const [x, y] = points[index - 1];
        // A manga cobre o braço todo; só o pulso (últimos 12%) e o punho têm a cor da luva.
        const sleeve = index > count * 0.88 ? arm.handColor : arm.color;
        const color = layer === 1 ? arm.outline : sleeve;
        graphics.circle(x, y, radius + (layer === 1 ? grow : 0)).fill(color);
      }
      // O punho: bolinha na ponta, um pouco mais grossa que o braço.
      graphics.circle(solved.handX, solved.handY, (FIST_PX * SKIN_SCALE) / 2 + (layer === 1 ? grow : 0)).fill(layer === 1 ? arm.outline : arm.handColor);
    }
  }
  graphics.visible = true;
}

// Ombreira (a caveira do ombro do Lorde, a peça de armadura): um quadro da folha com a base presa no ombro, por cima do braço.
// Anda um quarto do que a mão se afasta do repouso (no máximo 2 pixels da arte), em pixels INTEIROS da arte: o balanço de
// repouso (menos de 1 pixel) não a faz tremer e no soco ela puxa junto com o braço. As chamas piscam (2 quadros).
export function placePad(pad: Sprite, frames: Frames, sheet: Sheet, art: PadArt, behind: boolean, shoulder: Point, move: Point, nowMs: number): void {
  const texture = frames(sheet, `${behind ? art.back : art.front}-${Math.floor(nowMs / 125) % 2}`);
  pad.visible = texture !== null;
  if (!texture) return;
  let dx = Math.round((move.x * PAD_FOLLOW) / SKIN_SCALE);
  let dy = Math.round((move.y * PAD_FOLLOW) / SKIN_SCALE);
  const length = Math.hypot(dx, dy);
  if (length > PAD_MAX) {
    dx = Math.round((dx * PAD_MAX) / length);
    dy = Math.round((dy * PAD_MAX) / length);
  }
  pad.texture = texture;
  pad.scale.set(SKIN_SCALE);
  pad.position.set(shoulder.x + dx * SKIN_SCALE, shoulder.y + dy * SKIN_SCALE);
}

// Partículas de skin (magia do Lorde e do Imperador, fogo e fumaça na boca do Dinossauro). Sem estado: cada vaga renasce num
// ponto sorteado a cada ciclo, então só se reposicionam as imagens.
// Em que lado da boca nasce a partícula: o lado para onde o rosto olha; de frente, as vagas se alternam.
function mouthSide(facing: Dir8, slot: number): number {
  if (facing === "direita" || facing === "cima-direita") return 1;
  if (facing === "esquerda" || facing === "cima-esquerda") return -1;
  return slot % 2 === 0 ? 1 : -1;
}

const noise = (n: number) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

export function placeParticles(sparks: Sprite[], frames: Frames, sheet: Sheet, mode: "around" | "mouth", facing: Dir8, nowMs: number): void {
  const clock = nowMs / 1000;
  const hidden = mode === "mouth" && facing === "cima";
  sparks.forEach((spark, index) => {
    const slot = index + 1;
    const t = clock + (slot / PARTICLE_SLOTS) * PARTICLE_CYCLE_S;
    const cycle = Math.floor(t / PARTICLE_CYCLE_S);
    const age = (t % PARTICLE_CYCLE_S) / PARTICLE_CYCLE_S;
    const texture = hidden ? null : frames(sheet, `particula-${Math.min(3, Math.floor(age * 4))}`);
    spark.visible = texture !== null;
    if (!texture) return;
    const seed = slot * 7.31 + cycle * 1.97;
    let x: number;
    let y: number;
    if (mode === "mouth") {
      // Fogo e fumaça saindo pelas laterais da boca, subindo e abrindo para fora.
      const side = mouthSide(facing, slot);
      const startX = facing === "direita" || facing === "esquerda" ? 11.5 : 9.5;
      x = (startX + age * 4.5 + (noise(seed) - 0.5) * 1.5) * side;
      y = -(18.5 + age * 6.5 + (noise(seed + 3.3) - 0.5) * 1.5);
    } else {
      x = (noise(seed) - 0.5) * 1.4 * 16;
      y = -(0.25 + noise(seed + 3.3) * 1.4 + age * 0.6) * 16;
    }
    spark.texture = texture;
    spark.scale.set(SKIN_SCALE);
    spark.position.set(x * SKIN_SCALE, y * SKIN_SCALE);
  });
}
