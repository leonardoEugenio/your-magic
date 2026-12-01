import type { Frames } from "@/app/lib/pixi-textures";
import { buildingSheet } from "@/app/lib/sprites";
import type { Direction } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Bandeira na mão de quem a roubou (só aparência): o mesmo desenho da bandeira da
// casa, um pouco menor, com o mastro na mão, tremulando rápido (está correndo) e
// inclinada para trás de quem anda. De costas, ela fica atrás do corpo.

type Sprite = InstanceType<(typeof import("pixi.js"))["Sprite"]>;

const FRAME_MS = 1000 / 10;
const SCALE = 0.8;
const LEAN: Record<Direction, number> = { right: -0.35, left: 0.35, down: 0.12, up: -0.12 };

export function placeBanner(banner: Sprite, frames: Frames, team: Team | undefined, hand: { x: number; y: number }, look: Direction, now: number): void {
  banner.visible = team !== undefined;
  if (!team) return;
  const texture = frames(buildingSheet(team), `bandeira-${Math.floor(now / FRAME_MS) % 4}`);
  if (texture) banner.texture = texture;
  banner.position.set(hand.x + 1, hand.y + 4);
  banner.scale.set(look === "left" ? -SCALE : SCALE, SCALE);
  banner.rotation = LEAN[look];
  banner.zIndex = look === "up" ? -1 : 2;
}
