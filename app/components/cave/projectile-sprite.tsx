import type { CSSProperties } from "react";
import sheet from "@/public/sprites/efeitos/projeteis.json";
import type { Direction, VisibleProjectile } from "@/app/types/cave";

// Rotação do desenho (que aponta para a direita) para cada direção do voo.
const ROTATION: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

// Pixel art da skill pixel-art (be22): uma linha da folha por projétil, 2 quadros cada.
type SpriteName = "flecha" | "bala" | "tiro";
const SHEET_URL = "/sprites/efeitos/projeteis.png";
const TILE_PX = 16;
const DEFAULT_WIDTH = 0.35;

export function spriteFor(projectile: VisibleProjectile): SpriteName {
  if (["Pistola", "Sniper", "Shotgun", "Torreta"].includes(projectile.weapon ?? "")) return "bala";
  if (projectile.weapon === "Arco") return "flecha";
  return "tiro";
}

// Tamanho do desenho em células: cresce com a largura do tiro (0,35 → ~1 célula de comprimento).
export function projectileScale(width = DEFAULT_WIDTH): number {
  return 0.7 + width * 0.8;
}

// Projétil voando numa célula da caverna: o quadro da flecha, da bala ou do tiro
// genérico, pixelado, girado na direção do voo e animado só com CSS.
export function ProjectileSprite({ projectile }: { projectile: VisibleProjectile }) {
  const name = spriteFor(projectile);
  const first = sheet.frames[`${name}-0`].frame;
  const second = sheet.frames[`${name}-1`].frame;
  const scale = projectileScale(projectile.width);
  // 1 pixel da folha = `px` da tela.
  const px = `calc(var(--cell) * ${scale / TILE_PX})`;
  const style = {
    width: `calc(${px} * ${first.w})`,
    height: `calc(${px} * ${first.h})`,
    transform: `translate(-50%, -50%) rotate(${projectile.angle ?? ROTATION[projectile.direction]}deg)`,
    backgroundImage: `url(${SHEET_URL})`,
    backgroundSize: `calc(${px} * ${sheet.meta.size.w}) calc(${px} * ${sheet.meta.size.h})`,
    backgroundPosition: `calc(${px} * ${-first.x}) calc(${px} * ${-first.y})`,
    "--frame-from": `calc(${px} * ${-first.x})`,
    "--frame-to": `calc(${px} * ${-(second.x + (second.x - first.x))})`,
    "--frame-y": `calc(${px} * ${-first.y})`,
  } as CSSProperties;
  return (
    <span
      role="img"
      aria-label="Projétil"
      data-projectile={projectile.weaponType}
      data-sprite={name}
      data-variant={name === "bala" ? "bala" : undefined}
      data-direction={projectile.direction}
      data-frames={sheet.animations[name].length}
      className="projectile-pixel pointer-events-none absolute left-1/2 top-1/2"
      style={style}
    />
  );
}
