import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { buildingSheet } from "@/app/lib/sprites";
import type { PlayerView, VisibleFlag } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Pique bandeira no PixiJS (só aparência; as regras são de app/game/ctf.ts):
// a bandeira caída no chão, jogada num arco curto de onde o boneco estava, com a
// barra de tempo até ela voltar para a casa; e, no ponto que acaba a partida, uma
// chuva de confete nas cores do time que venceu.

type Pixi = typeof import("pixi.js");
type Container = InstanceType<Pixi["Container"]>;

const FLAG_FRAME_MS = 1000 / 6;
// O arremesso (tecla G): meio bloco, num arco baixinho.
const THROW_MS = 260;
const THROW_HEIGHT = 7;
const BAR = { w: 14, h: 2.5 };
const TEAM_COLORS: Record<Team, number[]> = { vermelho: [0xff8c74, 0xe0453a, 0xffd23e, 0xffffff], azul: [0x8cd4ff, 0x3a8fe0, 0xffd23e, 0xffffff] };
const CONFETTI = 90;
const CONFETTI_MS = 2200;

// `seenAt`: quando a tela viu a bandeira cair (o arremesso conta daí) · `syncedAt`: quando chegou o `returnMs` atual.
type Dropped = { box: Container; flag: InstanceType<Pixi["Sprite"]>; bar: InstanceType<Pixi["Graphics"]>; seenAt: number; syncedAt: number; data: VisibleFlag };
type Piece = { sprite: InstanceType<Pixi["Sprite"]>; vx: number; vy: number; spin: number };

export function createCtf(PIXI: Pixi, layer: Container, frames: Frames) {
  const dropped = new Map<Team, Dropped>();
  let burst: { box: Container; pieces: Piece[]; born: number } | null = null;
  let celebrated = false;

  function showDropped(data: VisibleFlag, now: number) {
    let item = dropped.get(data.team);
    if (!item || item.data.at?.x !== data.at?.x || item.data.at?.y !== data.at?.y) {
      item?.box.destroy({ children: true });
      const box = new PIXI.Container();
      const flag = new PIXI.Sprite();
      flag.anchor.set(0.3, 1);
      const bar = new PIXI.Graphics();
      box.addChild(flag, bar);
      layer.addChild(box);
      item = { box, flag, bar, seenAt: now, syncedAt: now, data };
      dropped.set(data.team, item);
    }
    item.data = data;
    item.syncedAt = now;
  }

  function startBurst(at: { x: number; y: number }, team: Team, now: number) {
    const box = new PIXI.Container();
    box.position.set((at.x + 0.5) * TILE_PX, (at.y + 0.3) * TILE_PX);
    const colors = TEAM_COLORS[team];
    const pieces = Array.from({ length: CONFETTI }, (_, i) => {
      const sprite = new PIXI.Sprite(PIXI.Texture.WHITE);
      sprite.width = 2 + (i % 2);
      sprite.height = 1.5 + (i % 3) * 0.5;
      sprite.tint = colors[i % colors.length];
      box.addChild(sprite);
      const angle = (i / CONFETTI) * Math.PI * 2 + (i % 7) * 0.3;
      const speed = 40 + (i % 9) * 9;
      return { sprite, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 70, spin: (i % 5) - 2 };
    });
    layer.addChild(box);
    burst = { box, pieces, born: now };
  }

  return {
    // Uma view nova: bandeiras caídas à vista e, se acabou de sair o ponto, o confete.
    sync(view: PlayerView, now: number) {
      const seen = new Set<Team>();
      for (const flag of view.flagStates ?? []) {
        if (flag.status !== "dropped" || !flag.at) continue;
        seen.add(flag.team);
        showDropped(flag, now);
      }
      for (const [team, item] of dropped) {
        if (seen.has(team)) continue;
        item.box.destroy({ children: true });
        dropped.delete(team);
      }
      if (view.match && !celebrated) startBurst(view.match.at, view.match.winner, now);
      celebrated = view.match !== undefined;
    },
    // A cada quadro: o pano tremula, o arremesso, a barra de tempo e o confete. Devolve true se algo mexeu.
    update(now: number): boolean {
      const frame = Math.floor(now / FLAG_FRAME_MS) % 4;
      for (const { box, flag, bar, seenAt, syncedAt, data } of dropped.values()) {
        const texture = frames(buildingSheet(data.team), `bandeira-${frame}`);
        if (texture) flag.texture = texture;
        const at = data.at!;
        const from = data.from ?? at;
        const t = Math.min(1, (now - seenAt) / THROW_MS);
        const x = from.x + (at.x - from.x) * t;
        const y = from.y + (at.y - from.y) * t;
        box.position.set((x + 0.5) * TILE_PX, (y + 0.9) * TILE_PX - Math.sin(Math.PI * t) * THROW_HEIGHT);
        flag.rotation = (1 - t) * 0.6;
        const left = Math.max(0, (data.returnMs ?? 0) - (now - syncedAt)) / (data.totalMs ?? 1);
        bar.clear().rect(-BAR.w / 2, -27, BAR.w, BAR.h).fill({ color: 0x1c1326, alpha: 0.85 }).rect(-BAR.w / 2 + 0.5, -26.5, (BAR.w - 1) * left, BAR.h - 1).fill(left > 0.3 ? 0xffd23e : 0xef4444);
      }
      if (burst) {
        const age = (now - burst.born) / 1000;
        for (const piece of burst.pieces) {
          piece.sprite.position.set(piece.vx * age, piece.vy * age + 90 * age * age);
          piece.sprite.rotation = piece.spin * age * 4;
          piece.sprite.alpha = Math.max(0, 1 - (now - burst.born) / CONFETTI_MS);
        }
        if (now - burst.born > CONFETTI_MS) {
          burst.box.destroy({ children: true });
          burst = null;
        }
      }
      return dropped.size > 0 || burst !== null;
    },
  };
}
