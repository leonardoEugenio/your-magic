import { TILE_PX } from "@/app/lib/map-chunks";

// Rastro do giro do machado (só aparência): um disco fraco do tamanho do alcance
// (2 blocos, be46) mostrando a área atingida, a borda dele e três lâminas de vento
// com cauda que some aos poucos. Gira junto com a arma.

type Pixi = typeof import("pixi.js");
type Graphics = InstanceType<Pixi["Graphics"]>;

// Raio do desenho em pixels: o alcance do giro (2 blocos).
export const WHIRL_RADIUS = 2 * TILE_PX;

const BLADES = 3;
// A cauda de cada lâmina: pedaços de arco cada vez mais finos e apagados.
const TAIL = [
  { from: -0.15, to: 0.35, width: 3, alpha: 0.95, color: 0xffffff },
  { from: -0.55, to: -0.15, width: 4, alpha: 0.55, color: 0x9fd8ff },
  { from: -0.95, to: -0.55, width: 3, alpha: 0.3, color: 0x9fd8ff },
  { from: -1.35, to: -0.95, width: 2, alpha: 0.15, color: 0x9fd8ff },
];

export function createWhirl(PIXI: Pixi): Graphics {
  const whirl = new PIXI.Graphics()
    .circle(0, 0, WHIRL_RADIUS)
    .fill({ color: 0x9fd8ff, alpha: 0.08 })
    .circle(0, 0, WHIRL_RADIUS)
    .stroke({ width: 1, color: 0xd8e4ff, alpha: 0.35 });
  for (let blade = 0; blade < BLADES; blade++) {
    const turn = (blade * 2 * Math.PI) / BLADES;
    for (const piece of TAIL) {
      whirl.arc(0, 0, WHIRL_RADIUS - 2, turn + piece.from, turn + piece.to).stroke({ width: piece.width, color: piece.color, alpha: piece.alpha });
    }
    // Um arco de dentro, mais curto: dá a sensação de ar sendo puxado para o centro.
    whirl.arc(0, 0, WHIRL_RADIUS * 0.55, turn - 0.6, turn + 0.2).stroke({ width: 2, color: 0xd8e4ff, alpha: 0.35 });
  }
  whirl.visible = false;
  whirl.zIndex = 4;
  return whirl;
}

// `spin`: a pose do giro agora (ou null, sem giro).
export function placeWhirl(whirl: Graphics, spin: { angle: number } | null): void {
  whirl.visible = spin !== null;
  if (!spin) return;
  whirl.position.set(0, -8);
  whirl.rotation = (spin.angle * Math.PI) / 180;
}
