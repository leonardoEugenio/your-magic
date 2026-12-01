import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { SHEETS, turretSheet } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Torretas no PixiJS (be39): a base do time na célula e o cano por cima, girado pelo
// ângulo que o servidor manda. Entre uma view e outra o cano gira suave até lá, um pouco
// mais rápido que o servidor (180°/s) para não ficar para trás. Ficam embaixo da sombra
// da visão, como a mineradora; a torreta já vista continua lá no ponto cego.

type Pixi = typeof import("pixi.js");
type Sprite = InstanceType<Pixi["Sprite"]>;

// Graus por milissegundo que o cano desenhado gira atrás do ângulo do servidor.
const DRAW_TURN_PER_MS = 0.27;

type Turret = { x: number; y: number; team: Team; angle: number; shown: number; base: Sprite; barrel: Sprite };

// Quanto falta para girar de `from` até `to` (com sinal, pelo caminho mais curto), em graus.
const gap = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;

// Gira de `from` em direção a `to` até `maxTurn` graus; chegando, fica exatamente em `to`.
export function turnStep(from: number, to: number, maxTurn: number): number {
  const missing = gap(from, to);
  return Math.abs(missing) <= maxTurn ? to : from + Math.sign(missing) * maxTurn;
}

export function createTurrets(PIXI: Pixi, layer: InstanceType<Pixi["Container"]>, frames: Frames) {
  const turrets = new Map<string, Turret>();
  let lastUpdate = 0;

  function dress(turret: Turret): boolean {
    const base = frames(turretSheet(turret.team), "torreta");
    const barrel = frames(SHEETS.torretaCano, "cano");
    if (!base || !barrel) return false;
    turret.base.texture = base;
    turret.barrel.texture = barrel;
    turret.base.position.set(turret.x * TILE_PX, turret.y * TILE_PX);
    turret.barrel.anchor.set(0.5, 0.5);
    turret.barrel.position.set((turret.x + 0.5) * TILE_PX, (turret.y + 0.5) * TILE_PX);
    turret.barrel.rotation = (turret.shown * Math.PI) / 180;
    return true;
  }

  function remove(key: string) {
    const turret = turrets.get(key);
    if (!turret) return;
    layer.removeChild(turret.base, turret.barrel);
    turrets.delete(key);
  }

  return {
    // Uma view nova: as torretas à vista e o ângulo delas; a que sumiu da vista caiu.
    sync(view: PlayerView) {
      view.rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) if (row[x] !== " ") remove(`${view.origin.x + x},${view.origin.y + y}`);
      });
      for (const structure of view.structures ?? []) {
        if (structure.type !== "torreta" || !structure.turret) continue;
        const x = view.origin.x + structure.x;
        const y = view.origin.y + structure.y;
        const key = `${x},${y}`;
        const known = turrets.get(key);
        const angle = structure.turret.angle;
        const turret = known ?? { x, y, team: structure.team, angle, shown: angle, base: new PIXI.Sprite(), barrel: new PIXI.Sprite() };
        if (!known) {
          layer.addChild(turret.base, turret.barrel);
          turrets.set(key, turret);
        }
        turret.angle = angle;
        const ready = dress(turret);
        turret.base.visible = ready;
        turret.barrel.visible = ready;
      }
    },
    // A cada quadro: o cano desenhado gira até o ângulo do servidor. Devolve true se girou.
    update(now: number): boolean {
      const passed = lastUpdate ? Math.min(100, now - lastUpdate) : 0;
      lastUpdate = now;
      let moved = false;
      for (const turret of turrets.values()) {
        if (turret.shown === turret.angle) continue;
        turret.shown = turnStep(turret.shown, turret.angle, DRAW_TURN_PER_MS * passed);
        turret.barrel.rotation = (turret.shown * Math.PI) / 180;
        moved = true;
      }
      return moved;
    },
  };
}
