import { towerLiftCells } from "@/app/lib/tower-lift";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { C4Sprite } from "@/app/components/cave/c4-sprite";
import { ExplosionBurst } from "@/app/components/cave/explosion-burst";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { WallDebris } from "@/app/components/cave/wall-debris";
import type { BreakingCell } from "@/app/hooks/use-cave-motion";
import type { CellChar, PlayerView, Position, VisiblePlayer } from "@/app/types/cave";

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
      {breaking.map((cell) => (
        // Chave pelo ponto do mapa: andar não recria o elemento nem recomeça a animação (be25).
        <Debris key={`debris-${origin.x + cell.x}-${origin.y + cell.y}`} x={origin.x + cell.x} y={origin.y + cell.y} char={cell.char} />
      ))}
      {chargeCells(view).map(({ x, y }) => (
        // Chave pela célula do mapa, uma por célula (be31): com chave repetida o
        // React perdia um C4 empilhado e o desenho ficava piscando para sempre.
        <div key={`c4-${x},${y}`} data-at={`${x},${y}`} className="absolute" style={cellPlacement(x, y)}>
          <C4Sprite />
        </div>
      ))}
      {view.projectiles.map((projectile, index) => (
        <div key={`shot-${projectile.id ?? index}`} data-at={`${origin.x + projectile.x},${origin.y + projectile.y}`} className="projectile-slide absolute"style={cellPlacement(origin.x + projectile.x, origin.y + projectile.y)}>
          <ProjectileSprite projectile={projectile} />
        </div>
      ))}
      {others.map((other) => (
        <OtherPlayer key={other.username} player={other} lift={towerLiftCells(view, other.floor ?? 0, other.at?.x ?? origin.x + other.x, other.at?.y ?? origin.y + other.y)} />
      ))}
      {/* Explosões de C4 (be16): a chave é o id, então cada uma anima uma vez só. */}
      {(view.explosions ?? []).map((explosion) => (
        <ExplosionBurst key={`boom-${explosion.id}`} explosion={explosion} left={origin.x + explosion.x} top={origin.y + explosion.y} />
      ))}
      {children}
    </div>
  );
}

// Células do mapa com C4 à vista, sem repetir (vários C4 na mesma célula = um desenho).
function chargeCells({ origin, charges = [] }: PlayerView): Position[] {
  const cells = new Map<string, Position>();
  for (const charge of charges) {
    const cell = { x: origin.x + charge.x, y: origin.y + charge.y };
    cells.set(`${cell.x},${cell.y}`, cell);
  }
  return [...cells.values()];
}

function Debris({ x, y, char }: { x: number; y: number; char: CellChar }) {
  return (
    <div data-debris-at={`${x},${y}`} className="cell-breaking absolute" style={cellPlacement(x, y)}>
      <WallDebris char={char} />
    </div>
  );
}

// Mesmo elemento enquanto o jogador está à vista: ele desliza, não pisca.
function OtherPlayer({ player, lift }: { player: VisiblePlayer; lift: number }) {
  return (
    <div data-sprite-of={player.username} data-floor={player.floor ?? 0} className="absolute left-0 top-0" style={{ width: "var(--cell)", height: "var(--cell)" }}>
      <PlayerSprite sprite={player} at={player.at} lift={lift} />
    </div>
  );
}
