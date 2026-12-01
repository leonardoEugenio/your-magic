import { memo } from "react";
import { breakingKey, type BreakingCell } from "@/app/hooks/use-cave-motion";
import { lightLevel } from "@/app/lib/cave-light";
import type { Explored } from "@/app/lib/explored";
import { knowledge, tilePropsAt } from "@/app/lib/tile-knowledge";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

type GridProps = { view: PlayerView; explored: Explored; breaking: readonly BreakingCell[] };

// O que a grade mostra. Views que só trazem outros jogadores e tiros andando
// deixam a grade como está (são até 30 por segundo, com 399 células cada).
function gridKey({ view, breaking }: GridProps): string {
  return [view.origin.x, view.origin.y, view.rows.join(""), JSON.stringify(view.cracks), JSON.stringify(view.charges), JSON.stringify(breaking)].join("|");
}

function sameGrid(before: GridProps, after: GridProps): boolean {
  return before.explored === after.explored && before.view.sightRows === after.view.sightRows && gridKey(before) === gridKey(after);
}

// Grade da janela, sem desenho (o desenho é do PixiJS): o que cada célula é e o
// quanto o jogador a vê — para leitores de tela e para os testes.
export const CaveGrid = memo(function CaveGrid({ view, explored, breaking }: GridProps) {
  const { known, visibility } = knowledge(view, explored);
  const { origin } = view;
  const cracked = new Map(view.cracks.map((crack) => [`${crack.x}-${crack.y}`, crack.stage]));
  const charges = new Set((view.charges ?? []).map((charge) => `${charge.x}-${charge.y}`));
  const breakingSet = new Set(breaking.map(breakingKey));

  function cellData(char: string, x: number, y: number) {
    const at = { x: origin.x + x, y: origin.y + y };
    const state = visibility(at.x, at.y);
    const tile = state === "desconhecido" ? null : tilePropsAt(known, at.x, at.y, cracked.get(`${x}-${y}`));
    return {
      "data-cell": char,
      "data-x": x,
      "data-y": y,
      "data-map-x": at.x,
      "data-map-y": at.y,
      "data-vis": state,
      "data-memory": state === "explorado" ? known(at.x, at.y) : undefined,
      "data-light": state === "visivel" ? lightLevel(x - CENTER_X, y - CENTER_Y, true).toFixed(2) : undefined,
      "data-tile": tile?.kind,
      "data-cracked": tile?.cracked ? "true" : undefined,
      "data-crack-stage": tile?.crackStage,
      "data-flag": tile?.flag,
      "data-charge": charges.has(`${x}-${y}`) ? "true" : undefined,
      "data-breaking": breakingSet.has(`${x}-${y}`) ? "true" : undefined,
    };
  }

  return (
    <div
      role="grid"
      aria-label="Caverna"
      className="pointer-events-none absolute inset-0 grid"
      style={{ gridTemplateColumns: `repeat(${VIEW_WIDTH}, minmax(0, 1fr))` }}
    >
      {view.rows.flatMap((row, y) =>
        Array.from(row).map((char, x) => <div key={`${x}-${y}`} role="gridcell" {...cellData(char, x, y)} />),
      )}
    </div>
  );
}, sameGrid);
