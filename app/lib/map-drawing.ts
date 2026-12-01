import type { Explored } from "@/app/lib/explored";
import { knowledge } from "@/app/lib/tile-knowledge";
import type { CellChar, PlayerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Desenho do mapa (minimapa e mapa do M), só aparência: uma célula = um quadradinho.
// O que o seu time nunca viu fica preto; o explorado aparece apagado (memória) e o
// que você enxerga agora, mais claro. Por cima: você, os parceiros, a sua bandeira e
// a bandeira inimiga, essa só se alguém do seu time já viu a casa dela.

export type MapArea = { x: number; y: number; w: number; h: number };

const COLORS = {
  unknown: "#07050b",
  floor: ["#6a5390", "#45345f"],
  wall: ["#b89ae0", "#7d63a3"],
  ore: ["#38bdf8", "#1e6a8c"],
  miner: ["#fbbf24", "#8a6a1e"],
};
const TEAM_COLOR: Record<Team, string> = { vermelho: "#ef4444", azul: "#3b82f6" };

function colorOf(char: CellChar | undefined, visible: boolean): string {
  if (!char) return COLORS.unknown;
  const shade = visible ? 0 : 1;
  if (char === "i") return COLORS.ore[shade];
  if (char === "M") return COLORS.miner[shade];
  if (char === "#" || char === "X" || char === "D") return COLORS.wall[shade];
  return COLORS.floor[shade];
}

// Centro da casa (onde fica a bandeira) de cada time.
export function flagsOf(view: PlayerView): Partial<Record<Team, { x: number; y: number }>> {
  const flags: Partial<Record<Team, { x: number; y: number }>> = {};
  for (const house of view.houses ?? []) flags[house.team] = { x: house.x + Math.floor(house.size / 2), y: house.y + Math.floor(house.size / 2) };
  return flags;
}

// Pinta `area` do mapa no canvas, `cell` px por célula, com as marcas por cima.
export function drawMap(ctx: CanvasRenderingContext2D, view: PlayerView, explored: Explored, area: MapArea, cell: number, names = false) {
  const { known, visibility } = knowledge(view, explored);
  ctx.fillStyle = COLORS.unknown;
  ctx.fillRect(0, 0, area.w * cell, area.h * cell);
  for (let y = 0; y < area.h; y++) {
    for (let x = 0; x < area.w; x++) {
      const mx = area.x + x;
      const my = area.y + y;
      const state = visibility(mx, my);
      if (state === "desconhecido") continue;
      ctx.fillStyle = colorOf(known(mx, my), state === "visivel");
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  const at = (point: { x: number; y: number }) => [(point.x - area.x + 0.5) * cell, (point.y - area.y + 0.5) * cell] as const;
  const enemy: Team = view.team === "vermelho" ? "azul" : "vermelho";
  const flags = flagsOf(view);
  // A bandeira inimiga só aparece se a casa dela já foi vista pelo seu time.
  const enemyFlag = flags[enemy];
  if (flags[view.team]) drawFlag(ctx, ...at(flags[view.team]!), cell, TEAM_COLOR[view.team]);
  if (enemyFlag && known(enemyFlag.x, enemyFlag.y)) drawFlag(ctx, ...at(enemyFlag), cell, TEAM_COLOR[enemy]);
  for (const ally of view.allies ?? []) drawDot(ctx, ...at(ally), cell, TEAM_COLOR[view.team], names ? ally.username : null);
  if (view.selfAt) drawDot(ctx, ...at(view.selfAt), cell, "#ffffff", names ? "você" : null);
}

function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, color: string, name: string | null) {
  const radius = Math.max(2.5, cell * 0.9);
  ctx.beginPath();
  ctx.arc(x, y, radius + 1.5, 0, Math.PI * 2);
  ctx.fillStyle = "#0e0914";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (!name) return;
  ctx.font = "bold 11px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#0e0914";
  ctx.strokeText(name, x, y - radius - 5);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(name, x, y - radius - 5);
}

// Bandeirinha: mastro claro e o pano na cor do time.
function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, color: string) {
  const size = Math.max(6, cell * 2.4);
  ctx.fillStyle = "#0e0914";
  ctx.fillRect(x - size * 0.2 - 1, y - size - 1, size * 0.95 + 2, size * 0.6 + 2);
  ctx.fillStyle = "#e8dcb8";
  ctx.fillRect(x - size * 0.2, y - size, Math.max(1.5, size * 0.12), size * 1.2);
  ctx.fillStyle = color;
  ctx.fillRect(x - size * 0.08, y - size, size * 0.75, size * 0.55);
}
