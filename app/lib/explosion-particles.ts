// Explosão de C4 (be15): clarão que cresce até o raio, fagulhas de fogo,
// fumaça e pedrinhas espalhando a partir da célula. Desenhada no PixiJS
// (app/lib/explosion-scene.ts); aqui ficam só as medidas e os tempos.

export type ParticleKind = "fire" | "smoke" | "rock";
// x, y: onde a partícula termina, em células a partir do centro · size: em células.
export type Particle = { x: number; y: number; size: number; color: number; kind: ParticleKind; delay: number };

// Cada tipo: cores, quantidade, giro inicial, alcance relativo, duração e escala do começo ao fim.
export const KINDS: Record<ParticleKind, { colors: number[]; count: number; turn: number; reach: number; ms: number; scale: [number, number]; alpha: number }> = {
  fire: { colors: [0xfde68a, 0xfbbf24, 0xf97316, 0xef4444], count: 24, turn: 0, reach: 1, ms: 500, scale: [1.3, 0.3], alpha: 1 },
  smoke: { colors: [0x6b7280, 0x4b5563, 0x9ca3af], count: 12, turn: 0.4, reach: 0.8, ms: 600, scale: [0.5, 1.6], alpha: 0.8 },
  rock: { colors: [0x78716c, 0x57534e, 0xa8a29e], count: 12, turn: 0.2, reach: 1, ms: 700, scale: [1.3, 0.3], alpha: 1 },
};

// O clarão: cresce de 20% até o diâmetro da explosão e some.
export const FLASH_MS = 450;
// Duração total (a partícula mais lenta, com atraso): depois disso a explosão sai da cena.
export const BURST_MS = 800;

function sizeOf(kind: ParticleKind, i: number): number {
  if (kind === "smoke") return 0.7;
  if (kind === "rock") return 0.25;
  return 0.35 + (i % 3) * 0.1;
}

// Espalhamento fixo (sem aleatório): mesmo desenho a cada explosão, ângulos
// em volta do centro e distâncias entre 55% e 100% do raio.
export function particlesFor(radius: number): Particle[] {
  const particles: Particle[] = [];
  let i = 0;
  for (const kind of Object.keys(KINDS) as ParticleKind[]) {
    const { colors, count, turn, reach } = KINDS[kind];
    for (let index = 0; index < count; index++, i++) {
      const angle = (index / count) * Math.PI * 2 + turn;
      const distance = radius * (0.55 + ((i * 37) % 10) / 22) * reach;
      particles.push({
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        size: sizeOf(kind, i),
        color: colors[index % colors.length],
        kind,
        delay: kind === "smoke" ? 80 : (i % 4) * 15,
      });
    }
  }
  return particles;
}

// "ease-out" do CSS, aproximado: rápido no começo, macio no fim.
export const easeOut = (t: number) => 1 - (1 - t) ** 2.2;
