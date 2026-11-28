import type { ArtNode } from "@/app/lib/tile-art";

// Pinta a arte de um tile (app/lib/tile-art.ts) num canvas 2D, em (left, top),
// 1 unidade do tile = 1 pixel. Só o que a arte usa: grupos com opacidade,
// retângulos e caminhos retos (M/H/V/Z) dos blocos de pedra.

export type PaintTarget = Pick<
  CanvasRenderingContext2D,
  "fillStyle" | "globalAlpha" | "fillRect" | "beginPath" | "moveTo" | "lineTo" | "closePath" | "fill"
>;

const num = (value: string | number | undefined, fallback = 0) => (value === undefined ? fallback : Number(value));

export function paintArt(ctx: PaintTarget, nodes: ArtNode[], left: number, top: number, alpha = 1): void {
  for (const node of nodes) {
    const opacity = alpha * num(node.attrs.opacity, 1);
    if (node.tag === "g") {
      paintArt(ctx, node.children, left, top, opacity);
      continue;
    }
    ctx.globalAlpha = opacity;
    ctx.fillStyle = String(node.attrs.fill);
    if (node.tag === "rect") {
      ctx.fillRect(left + num(node.attrs.x), top + num(node.attrs.y), num(node.attrs.width), num(node.attrs.height));
    } else {
      tracePath(ctx, String(node.attrs.d), left, top);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// Caminho só com M, H, V e Z (coordenadas absolutas).
function tracePath(ctx: PaintTarget, d: string, left: number, top: number) {
  let x = 0;
  let y = 0;
  ctx.beginPath();
  for (const [, command, args] of d.matchAll(/([MHVZ])([^MHVZ]*)/g)) {
    const values = args.trim().split(/\s+/).filter(Boolean).map(Number);
    if (command === "M") {
      [x, y] = values;
      ctx.moveTo(left + x, top + y);
    } else if (command === "H") {
      x = values[0];
      ctx.lineTo(left + x, top + y);
    } else if (command === "V") {
      y = values[0];
      ctx.lineTo(left + x, top + y);
    } else {
      ctx.closePath();
    }
  }
}
