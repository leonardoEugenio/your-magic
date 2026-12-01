// Rastro do giro do machado (só aparência): dois arcos claros opostos em volta do
// boneco, do tamanho do alcance (1,5 bloco), mais um anel bem fraco. Gira junto com a arma.

type Pixi = typeof import("pixi.js");
type Graphics = InstanceType<Pixi["Graphics"]>;

const RADIUS = 21;

export function createWhirl(PIXI: Pixi): Graphics {
  const whirl = new PIXI.Graphics().circle(0, 0, RADIUS + 1).stroke({ width: 1, color: 0xd8e4ff, alpha: 0.25 });
  for (const turn of [0, Math.PI]) {
    whirl.arc(0, 0, RADIUS, turn - 0.9, turn + 0.6).stroke({ width: 4, color: 0x9fd8ff, alpha: 0.5 });
    whirl.arc(0, 0, RADIUS, turn - 0.6, turn + 0.6).stroke({ width: 2, color: 0xffffff, alpha: 0.9 });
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
