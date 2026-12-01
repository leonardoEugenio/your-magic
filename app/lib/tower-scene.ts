import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { towerSheet } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";
import { STRUCTURES, type StructureType } from "@/app/types/structure";

// Torres de Vigia no PixiJS: a torre é ALTA (dois blocos de altura), então não cabe num
// tile do terreno. A plataforma é um sprite de 16 x 32 com os pés na célula dela, e o
// pé da escada, um sprite de 16 x 16 na célula de entrada, virado para o lado da torre.
//
// Cada torre existe em dois desenhos: o nítido, junto dos bonecos e ordenado pelos pés
// (quem passa na frente aparece sobre ela, quem passa atrás fica escondido), só para a
// torre que está à vista agora; e o da memória, embaixo da sombra da visão, que fica
// para toda torre já vista, como os muros: no ponto cego ela continua lá, escurecida.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;
type Team = "vermelho" | "azul";

type Cell = { x: number; y: number; type: StructureType; team: Team; health: number };

// Lados da torre em relação à entrada, com o nome do quadro da escada.
const SIDES = [
  { dx: 0, dy: -1, frame: "escada-cima" },
  { dx: 1, dy: 0, frame: "escada-direita" },
  { dx: 0, dy: 1, frame: "escada-baixo" },
  { dx: -1, dy: 0, frame: "escada-esquerda" },
] as const;

export function createTowers(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, memoryLayer: InstanceType<Pixi["Container"]>, frames: Frames) {
  memoryLayer.sortableChildren = true;
  const crisp = new Map<string, Sprite>();
  const memory = new Map<string, Sprite>();
  // Torres já vistas (por célula), como a memória de construções do mapa.
  const known = new Map<string, Cell>();

  function spriteAt(pool: Map<string, Sprite>, parent: InstanceType<Pixi["Container"]>, key: string): Sprite {
    let sprite = pool.get(key);
    if (!sprite) {
      sprite = new PIXI.Sprite();
      parent.addChild(sprite);
      pool.set(key, sprite);
    }
    return sprite;
  }

  // Põe o desenho da célula no sprite. Devolve false se a arte ainda não carregou.
  function dress(sprite: Sprite, cell: Cell, all: Map<string, Cell>): boolean {
    const sheet = towerSheet(cell.team);
    if (cell.type === "torre_plataforma") {
      const damaged = cell.health <= STRUCTURES.torre_plataforma.health / 2;
      const texture = frames(sheet, damaged ? "torre-rachada" : "torre");
      if (!texture) return false;
      sprite.texture = texture;
      sprite.anchor.set(0, 1);
      sprite.position.set(cell.x * TILE_PX, (cell.y + 1) * TILE_PX);
      sprite.zIndex = (cell.y + 1) * TILE_PX;
      return true;
    }
    // Entrada: a escada aponta para o lado onde está a plataforma.
    const side = SIDES.find(({ dx, dy }) => all.get(`${cell.x + dx},${cell.y + dy}`)?.type === "torre_plataforma");
    const texture = side && frames(sheet, side.frame);
    if (!side || !texture) return false;
    sprite.texture = texture;
    sprite.anchor.set(0, 0);
    sprite.position.set(cell.x * TILE_PX, cell.y * TILE_PX);
    // Torre abaixo da entrada: a torre alta cobriria a escada, então ela passa por cima.
    sprite.zIndex = side.dy === 1 ? (cell.y + 2) * TILE_PX + 1 : cell.y * TILE_PX;
    return true;
  }

  return {
    // Uma view nova: guarda as torres vistas, mostra as à vista e deixa as outras na memória.
    sync(view: PlayerView) {
      // O que está à vista agora vale o que a view diz: a torre que sumiu daí foi destruída.
      view.rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) if (row[x] !== " ") known.delete(`${view.origin.x + x},${view.origin.y + y}`);
      });
      const current = new Set<string>();
      for (const s of view.structures ?? []) {
        if (s.type !== "torre_plataforma" && s.type !== "torre_entrada") continue;
        const cell: Cell = { ...s, x: view.origin.x + s.x, y: view.origin.y + s.y };
        known.set(`${cell.x},${cell.y}`, cell);
        current.add(`${cell.x},${cell.y}`);
      }
      for (const [key, cell] of known) {
        const memorySprite = spriteAt(memory, memoryLayer, key);
        memorySprite.visible = dress(memorySprite, cell, known);
        const crispSprite = spriteAt(crisp, layer, key);
        crispSprite.visible = current.has(key) && dress(crispSprite, cell, known);
      }
      for (const [key, sprite] of memory) {
        if (known.has(key)) continue;
        sprite.visible = false;
        crisp.get(key)!.visible = false;
      }
    },
  };
}
