import { BURST_MS, easeOut, FLASH_MS, KINDS, particlesFor, type Particle } from "@/app/lib/explosion-particles";
import { TILE_PX } from "@/app/lib/map-chunks";
import { currentQuality } from "@/app/lib/quality";
import type { PlayerView } from "@/app/types/cave";

// Explosões de C4 no PixiJS. Antes eram 49 elementos HTML por explosão,
// animados pelo navegador quadro a quadro na linha principal: com várias
// bombas na tela o jogo engasgava. Aqui são sprites da GPU, com o mesmo
// desenho e os mesmos tempos. Cada explosão toca uma vez só.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;
type Texture = InstanceType<Pixi["Texture"]>;

// Lado das texturas desenhadas e quanto do lado o disco ocupa (o resto é brilho ou borda macia).
const SIZE = 32;
const DISC = { fire: 0.55, smoke: 0.8 };

type Burst = { born: number; box: InstanceType<Pixi["Container"]>; flash: Sprite; diameter: number; parts: { sprite: Sprite; particle: Particle }[] };

function radial(PIXI: Pixi, stops: [number, string][]): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, SIZE, SIZE);
  return new PIXI.Texture({ source: new PIXI.CanvasSource({ resource: canvas }) });
}

export function createExplosions(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>) {
  const textures = {
    // Clarão: branco quente no meio, dourado, vermelho e nada na borda.
    flash: radial(PIXI, [[0, "#fff7d6"], [0.35, "#fbbf24"], [0.65, "rgba(239, 68, 68, 0.6)"], [0.72, "rgba(239, 68, 68, 0)"]]),
    // Fagulha (pintada pela cor dela): disco cheio com brilho em volta.
    fire: radial(PIXI, [[0, "#ffffff"], [DISC.fire - 0.02, "#ffffff"], [DISC.fire, "rgba(255, 255, 255, 0.55)"], [1, "rgba(255, 255, 255, 0)"]]),
    // Fumaça: disco de borda macia.
    smoke: radial(PIXI, [[0, "#ffffff"], [DISC.smoke - 0.15, "#ffffff"], [1, "rgba(255, 255, 255, 0)"]]),
  };
  const seen = new Set<number>();
  const bursts: Burst[] = [];

  function spawn(x: number, y: number, radius: number, now: number) {
    const box = new PIXI.Container();
    box.position.set((x + 0.5) * TILE_PX, (y + 0.5) * TILE_PX);
    const flash = new PIXI.Sprite(textures.flash);
    flash.anchor.set(0.5);
    box.addChild(flash);
    // Gráficos leves: metade das partículas.
    const light = currentQuality() === "leve";
    const parts = particlesFor(radius)
      .filter((_, index) => !light || index % 2 === 0)
      .map((particle) => {
        const sprite = new PIXI.Sprite(particle.kind === "rock" ? PIXI.Texture.WHITE : textures[particle.kind]);
        sprite.anchor.set(0.5);
        sprite.tint = particle.color;
        box.addChild(sprite);
        return { sprite, particle };
      });
    layer.addChild(box);
    bursts.push({ born: now, box, flash, diameter: (radius * 2 + 1) * TILE_PX, parts });
  }

  // Tamanho base do sprite, em px do tile: o disco das texturas desenhadas fica do tamanho da partícula.
  function baseSize(particle: Particle): number {
    const px = particle.size * TILE_PX;
    return particle.kind === "rock" ? px : px / DISC[particle.kind];
  }

  function draw(burst: Burst, age: number) {
    const u = Math.min(1, age / FLASH_MS);
    burst.flash.width = burst.flash.height = burst.diameter * (0.2 + 0.8 * easeOut(u));
    burst.flash.alpha = u < 0.4 ? 0.95 - (0.25 * u) / 0.4 : 0.7 * (1 - (u - 0.4) / 0.6);
    for (const { sprite, particle } of burst.parts) {
      const kind = KINDS[particle.kind];
      const t = Math.min(1, Math.max(0, (age - particle.delay) / kind.ms));
      const eased = easeOut(t);
      sprite.position.set(particle.x * TILE_PX * eased, particle.y * TILE_PX * eased);
      const size = baseSize(particle) * (kind.scale[0] + (kind.scale[1] - kind.scale[0]) * eased);
      sprite.width = sprite.height = size;
      sprite.alpha = t >= 1 ? 0 : kind.alpha * (1 - eased);
    }
  }

  return {
    // Explosões novas da view começam agora (as já vistas não recomeçam).
    sync(view: PlayerView, now: number) {
      for (const explosion of view.explosions ?? []) {
        if (seen.has(explosion.id)) continue;
        seen.add(explosion.id);
        spawn(view.origin.x + explosion.x, view.origin.y + explosion.y, explosion.radius, now);
      }
      // Ids antigos não voltam: a lista não cresce para sempre.
      if (seen.size > 500) for (const id of [...seen].slice(0, 250)) seen.delete(id);
    },
    // A cada quadro. Devolve true se alguma explosão mudou na tela.
    update(now: number): boolean {
      const animating = bursts.length > 0;
      for (let index = bursts.length - 1; index >= 0; index--) {
        const burst = bursts[index];
        const age = now - burst.born;
        if (age < BURST_MS) {
          draw(burst, age);
          continue;
        }
        burst.box.destroy({ children: true });
        bursts.splice(index, 1);
      }
      return animating;
    },
  };
}
