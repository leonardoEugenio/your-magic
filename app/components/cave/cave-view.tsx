"use client";

import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type ViewChar } from "@/app/types/cave";

type CaveViewProps = {
  view: PlayerView;
  username: string;
};

const CELL_CLASS: Record<ViewChar, string> = {
  "#": "bg-stone-600",
  ".": "bg-stone-300",
  X: "bg-stone-900",
  r: "bg-red-500",
  b: "bg-blue-500",
  " ": "bg-black",
};

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);

export function CaveView({ view, username }: CaveViewProps) {
  const others = view.players.filter((visible) => visible.username !== username);

  return (
    <div
      role="grid"
      aria-label="Caverna"
      className="grid w-full max-w-3xl border border-neutral-700"
      style={{ gridTemplateColumns: `repeat(${VIEW_WIDTH}, minmax(0, 1fr))` }}
    >
      {view.rows.flatMap((row, y) =>
        Array.from(row).map((char, x) => {
          const isSelf = x === CENTER_X && y === CENTER_Y;
          const other = others.find((visible) => visible.x === x && visible.y === y);
          return (
            <div
              key={`${x}-${y}`}
              data-cell={char}
              data-x={x}
              data-y={y}
              className={`flex aspect-square items-center justify-center ${CELL_CLASS[char as ViewChar] ?? CELL_CLASS[" "]}`}
            >
              {isSelf && (
                <span data-player="self" aria-label="Você" className="h-3/4 w-3/4 rounded-full border-2 border-white bg-amber-400" />
              )}
              {other && (
                <span
                  data-player="other"
                  title={other.username}
                  className={`h-3/4 w-3/4 rounded-full border-2 border-white ${other.team === "vermelho" ? "bg-red-700" : "bg-blue-700"}`}
                />
              )}
            </div>
          );
        }),
      )}
    </div>
  );
}
