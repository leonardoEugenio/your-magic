import type { createActors } from "@/app/lib/actor-scene";
import { TILE_PX } from "@/app/lib/map-chunks";

// Um PIXI de mentira: os sprites só guardam o que a cena põe neles (a textura é o nome do quadro).
export class FakeNode {
  children: FakeNode[] = [];
  texture: string | null = null;
  visible = true;
  anchor = { set: () => {} };
  scale = { set: () => {} };
  position = { x: 0, y: 0, set: (x: number, y: number) => Object.assign(this.position, { x, y }) };
  addChild = (...children: FakeNode[]) => this.children.push(...children);
  ellipse = () => this;
  rect = () => this;
  fill = () => this;
}
export const PIXI = { Sprite: FakeNode, Container: FakeNode, Graphics: FakeNode } as unknown as Parameters<typeof createActors>[0];
export const frames = ((_sheet: unknown, name: string) => name) as unknown as Parameters<typeof createActors>[2];
export const asLayer = (node: FakeNode) => node as unknown as Parameters<typeof createActors>[1];
export const spriteAt = (layer: FakeNode, x: number, y: number) => layer.children.find((sprite) => sprite.position.x === x * TILE_PX && sprite.position.y === y * TILE_PX)!;
export const textures = (node: FakeNode): string[] => [...(node.visible && node.texture ? [node.texture] : []), ...node.children.flatMap(textures)];
