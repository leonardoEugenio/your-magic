import type { CSSProperties, ReactNode, RefObject } from "react";
import { C4Sprite } from "@/app/components/cave/c4-sprite";
import { HouseRoofs } from "@/app/components/cave/house-roof";
import { ExplosionBurst } from "@/app/components/cave/explosion-burst";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { WallDebris } from "@/app/components/cave/wall-debris";
import { breakingKey, type BreakingCell } from "@/app/hooks/use-cave-motion";
import type { CellChar, PlayerView, VisiblePlayer } from "@/app/types/cave";

const cells = (n: number) => `calc(var(--cell) * ${n})`;

export function cellPlacement(x: number, y: number): CSSProperties {
  return { left: cells(x), top: cells(y), width: "var(--cell)", height: "var(--cell)" };
}

type Props = {
  layerRef: RefObject<HTMLDivElement | null>;
  view: PlayerView;
  username: string;
  breaking: readonly BreakingCell[];
  // Extras presos ao mapa (prévia da construção, área da base).
  children?: ReactNode;
};

// Tudo que fica preso ao mapa e anda com a câmera, em células do mapa. A
// camada e os outros bonecos são movidos a cada quadro por useCaveRenderer.
export function CameraLayer({ layerRef, view, username, breaking, children }: Props) {
  const { origin } = view;
  const others = view.players.filter((visible) => visible.username !== username);
  return (
    <div ref={layerRef} data-cave-camera className="pointer-events-none absolute left-0 top-0 h-full w-full will-change-transform">
      <HouseRoofs view={view} />
      {breaking.map((cell) => (
        <Debris key={`debris-${breakingKey(cell)}`} x={origin.x + cell.x} y={origin.y + cell.y} char={cell.char} />
      ))}
      {(view.charges ?? []).map((charge) => (
        <div key={`c4-${charge.x},${charge.y}`} data-at={`${origin.x + charge.x},${origin.y + charge.y}`} className="absolute" style={cellPlacement(origin.x + charge.x, origin.y + charge.y)}>
          <C4Sprite />
        </div>
      ))}
      {view.projectiles.map((projectile, index) => (
        <div key={`shot-${projectile.id ?? index}`} data-at={`${origin.x + projectile.x},${origin.y + projectile.y}`} className="projectile-slide absolute"style={cellPlacement(origin.x + projectile.x, origin.y + projectile.y)}>
          <ProjectileSprite projectile={projectile} />
        </div>
      ))}
      {others.map((other) => (
        <OtherPlayer key={other.username} player={other} />
      ))}
      {/* Explosões de C4 (be16): a chave é o id, então cada uma anima uma vez só. */}
      {(view.explosions ?? []).map((explosion) => (
        <ExplosionBurst key={`boom-${explosion.id}`} explosion={explosion} left={origin.x + explosion.x} top={origin.y + explosion.y} />
      ))}
      {children}
    </div>
  );
}

function Debris({ x, y, char }: { x: number; y: number; char: CellChar }) {
  return (
    <div data-debris-at={`${x},${y}`} className="cell-breaking absolute" style={cellPlacement(x, y)}>
      <WallDebris char={char} />
    </div>
  );
}

// Mesmo elemento enquanto o jogador está à vista: ele desliza, não pisca.
function OtherPlayer({ player }: { player: VisiblePlayer }) {
  return (
    <div data-sprite-of={player.username} data-floor={player.floor ?? 0} className="absolute left-0 top-0" style={{ width: "var(--cell)", height: "var(--cell)" }}>
      {/* O aumento do telhado fica no desenho: no elemento que anda, ele ampliaria o deslocamento. */}
      <div className={`h-full w-full ${player.floor === 1 ? "on-roof" : ""}`}>
        <PlayerSprite sprite={player} />
      </div>
    </div>
  );
}
