"use client";

import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { WallDebris } from "@/app/components/cave/wall-debris";
import { useCaveMotion } from "@/app/hooks/use-cave-motion";
import {
  VIEW_HEIGHT,
  VIEW_WIDTH,
  type PlayerView,
  type ViewChar,
} from "@/app/types/cave";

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
  const others = view.players.filter(
    (visible) => visible.username !== username,
  );
  const { gridRef, breaking } = useCaveMotion(view);

  return (
    // A janela 21 × 15 cabe inteira na área do jogo (container de tamanho),
    // centralizada, com células quadradas; o que sobra é a escuridão da página.
    <div
      data-cave-frame
      className="absolute inset-0 m-auto overflow-hidden"
      style={{ width: `min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT})`, aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}` }}
    >
      <div
        ref={gridRef}
        role="grid"
        aria-label="Caverna"
        className="grid w-full"
        style={{ gridTemplateColumns: `repeat(${VIEW_WIDTH}, minmax(0, 1fr))` }}
      >
        {view.rows.flatMap((row, y) =>
          Array.from(row).map((char, x) => {
            const isSelf = x === CENTER_X && y === CENTER_Y;
            const other = others.find(
              (visible) => visible.x === x && visible.y === y,
            );
            const isBreaking = breaking.has(`${x}-${y}`);
            return (
              <div
                key={`${x}-${y}`}
                data-cell={char}
                data-x={x}
                data-y={y}
                data-breaking={isBreaking ? "true" : undefined}
                className={`relative flex aspect-square items-center justify-center ${CELL_CLASS[char as ViewChar] ?? CELL_CLASS[" "]} ${isBreaking ? "cell-breaking" : ""}`}
              >
                {isBreaking && <WallDebris />}
                {isSelf && <PlayerSprite sprite={view.self} self />}
                {other && <PlayerSprite sprite={other} />}
                {view.projectiles
                  .filter((projectile) => projectile.x === x && projectile.y === y)
                  .map((projectile, index) => (
                    <ProjectileSprite key={index} projectile={projectile} />
                  ))}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
