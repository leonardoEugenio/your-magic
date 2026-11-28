"use client";

import { memo, type CSSProperties } from "react";
import { CaveTile, type TileKind } from "@/app/components/cave/cave-tile";
import { C4Sprite } from "@/app/components/cave/c4-sprite";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { WallDebris } from "@/app/components/cave/wall-debris";
import { useCaveMotion } from "@/app/hooks/use-cave-motion";
import { useExplored } from "@/app/hooks/use-explored";
import { lightLevel, PENUMBRA, type Visibility } from "@/app/lib/cave-light";
import { cellKey, type Explored } from "@/app/lib/explored";
import { VIEW_HEIGHT, VIEW_WIDTH, type CellChar, type PlayerView, type Position } from "@/app/types/cave";

type CaveViewProps = {
  view: PlayerView;
  username: string;
  aimAngle?: number;
  onAim?: (angle: number) => void;
  onAttack?: (angle: number) => void;
};

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
// Quantas células lembradas desenhar em volta da janela: o bastante para a
// caverna chegar às bordas da tela, inclusive no celular em pé.
const MEMORY_MARGIN_X = 16;
const MEMORY_MARGIN_Y = 20;
// A camada de sombra desfocada vai um pouco além da janela (borda suave).
const LIGHT_MARGIN = 2;

const TILE_KIND: Partial<Record<CellChar, TileKind>> = { "#": "wall", X: "rock", ".": "floor", r: "floor", b: "floor" };
const isStone = (char: CellChar | undefined) => char === "#" || char === "X";

// Posição de uma célula em relação à janela, em múltiplos do tamanho da célula.
function cellPlacement(x: number, y: number): CSSProperties {
  return {
    left: `calc(var(--cell) * ${x})`,
    top: `calc(var(--cell) * ${y})`,
    width: "var(--cell)",
    height: "var(--cell)",
  };
}

// O que o jogador sabe de cada célula do mapa: o que vê agora ou o que lembra.
function knowledge(view: PlayerView, explored: Explored) {
  const { origin } = view;
  const visibleChar = (x: number, y: number): CellChar | undefined => {
    const char = view.rows[y - origin.y]?.[x - origin.x];
    return char && char !== " " ? (char as CellChar) : undefined;
  };
  const known = (x: number, y: number) => visibleChar(x, y) ?? explored.get(cellKey(x, y));
  const visibility = (x: number, y: number): Visibility => {
    if (visibleChar(x, y)) return "visivel";
    return explored.has(cellKey(x, y)) ? "explorado" : "desconhecido";
  };
  return { known, visibility };
}

// Cada bloco só é desenhado de novo quando o que ele mostra muda (tipo, lugar no
// mapa, bordas, rachadura): mexer a mira ou outro jogador andando não redesenha
// a caverna, que pode ter milhares de blocos lembrados.
const MemoCaveTile = memo(CaveTile);

// Desenho da célula (x, y) do mapa, com bordas e sombras que dependem dos vizinhos.
type TileProps = { at: Position; known: (x: number, y: number) => CellChar | undefined; cracked?: boolean };

const FLAG_TEAM: Partial<Record<CellChar, "vermelho" | "azul">> = { r: "vermelho", b: "azul" };

function Tile({ at, known, cracked = false }: TileProps) {
  const char = known(at.x, at.y) as CellChar;
  const kind = TILE_KIND[char];
  if (!kind) return null;
  const above = known(at.x, at.y - 1);
  const below = known(at.x, at.y + 1);
  const stone = kind !== "floor";
  return (
    <MemoCaveTile
      kind={kind}
      x={at.x}
      y={at.y}
      front={stone && below !== undefined && !isStone(below)}
      rim={stone && above !== undefined && !isStone(above)}
      shadow={!stone && isStone(above)}
      cracked={cracked}
      flag={FLAG_TEAM[char]}
    />
  );
}

export function CaveView({ view, username, aimAngle = view.aimAngle ?? 0, onAim = () => {}, onAttack = () => {} }: CaveViewProps) {
  const { gridRef, breaking } = useCaveMotion(view);

  return (
    // A janela 21 × 15 cabe inteira na área do jogo, centralizada e com
    // células quadradas (--cell). O desenho transborda dela até as bordas da
    // tela; quem corta é a própria tela (overflow da página).
    <div
      data-cave-frame
      data-aim-angle={aimAngle}
      onMouseMove={(event) => {
        if (event.movementX === 0 && event.movementY === 0) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        const centerX = bounds.left + bounds.width / 2;
        const centerY = bounds.top + bounds.height / 2;
        const dx = event.clientX - centerX;
        const dy = event.clientY - centerY;
        if (dx * dx + dy * dy < 16) return;
        onAim((Math.atan2(dy, dx) * 180) / Math.PI);
      }}
      onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const dx = event.clientX - (bounds.left + bounds.width / 2);
        const dy = event.clientY - (bounds.top + bounds.height / 2);
        const angle = dx * dx + dy * dy < 16 ? aimAngle : (Math.atan2(dy, dx) * 180) / Math.PI;
        onAim(angle);
        onAttack(angle);
      }}
      className="absolute inset-0 m-auto"
      style={
        {
          width: `min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT})`,
          aspectRatio: `${VIEW_WIDTH} / ${VIEW_HEIGHT}`,
          "--cell": `calc(min(100cqw, 100cqh * ${VIEW_WIDTH} / ${VIEW_HEIGHT}) / ${VIEW_WIDTH})`,
        } as CSSProperties
      }
    >
      {/* O "mundo" desliza inteiro a cada passo: memória, janela e luz juntas. */}
      <div ref={gridRef} data-cave-world className="relative h-full w-full will-change-transform">
        <AimReticle angle={aimAngle} />
        <CaveLayers view={view} username={username} breaking={breaking} />
      </div>
    </div>
  );
}

// A mira muda a cada movimento do mouse: fica separada para não redesenhar a caverna.
function AimReticle({ angle }: { angle: number }) {
  return (
    <svg
      data-aim-reticle
      aria-hidden="true"
      className="pointer-events-none absolute z-20 overflow-visible"
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      style={{ width: "100%", height: "100%" }}
    >
      <circle cx={CENTER_X + 0.5} cy={CENTER_Y + 0.5} r={1.12} fill="none" stroke="#42b9ff" strokeWidth={0.13} strokeDasharray="0.65 0.2" />
      <g transform={`translate(${CENTER_X + 0.5} ${CENTER_Y + 0.5}) rotate(${angle})`}>
        <line x1="0.45" y1="0" x2="1.45" y2="0" stroke="#42b9ff" strokeWidth={0.16} strokeLinecap="round" />
      </g>
    </svg>
  );
}

type CaveLayersProps = { view: PlayerView; username: string; breaking: readonly string[] };

// Memória, janela de visão e luz. Só é desenhada de novo quando chega outra view.
const CaveLayers = memo(function CaveLayers({ view, username, breaking: breakingList }: CaveLayersProps) {
  const others = view.players.filter((visible) => visible.username !== username);
  const breaking = new Set(breakingList);
  const cracked = new Set(view.cracks.map((crack) => `${crack.x}-${crack.y}`));
  const charges = new Set((view.charges ?? []).map((charge) => `${charge.x}-${charge.y}`));
  const explored = useExplored(view);
  const { known, visibility } = knowledge(view, explored);
  const { origin } = view;

  // Escuridão (0 = clara, 1 = preta) de cada célula, relativa à janela.
  function darkness(x: number, y: number): number {
    const state = visibility(origin.x + x, origin.y + y);
    if (state === "visivel") return 1 - lightLevel(x - CENTER_X, y - CENTER_Y);
    return state === "explorado" ? 1 - PENUMBRA : 1;
  }

  const insideWindow = (x: number, y: number) => x >= 0 && y >= 0 && x < VIEW_WIDTH && y < VIEW_HEIGHT;
  const nearWindow = (x: number, y: number) =>
    x >= -LIGHT_MARGIN && y >= -LIGHT_MARGIN && x < VIEW_WIDTH + LIGHT_MARGIN && y < VIEW_HEIGHT + LIGHT_MARGIN;

  // Células lembradas fora da janela: a caverna continua até as bordas da tela.
  const memory = [...explored.keys()].flatMap((key) => {
    const [mapX, mapY] = key.split(",").map(Number);
    const x = mapX - origin.x;
    const y = mapY - origin.y;
    if (insideWindow(x, y)) return [];
    if (Math.abs(x - CENTER_X) > CENTER_X + MEMORY_MARGIN_X || Math.abs(y - CENTER_Y) > CENTER_Y + MEMORY_MARGIN_Y) return [];
    return [{ key, x, y, at: { x: mapX, y: mapY } }];
  });

  const shadows: { x: number; y: number; alpha: number }[] = [];
  for (let y = -LIGHT_MARGIN; y < VIEW_HEIGHT + LIGHT_MARGIN; y++) {
    for (let x = -LIGHT_MARGIN; x < VIEW_WIDTH + LIGHT_MARGIN; x++) {
      const alpha = darkness(x, y);
      if (alpha > 0) shadows.push({ x, y, alpha });
    }
  }

  return (
    <>
        <div
          data-cave-memory
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={{
            left: `calc(var(--cell) * ${-MEMORY_MARGIN_X})`,
            top: `calc(var(--cell) * ${-MEMORY_MARGIN_Y})`,
            width: `calc(var(--cell) * ${VIEW_WIDTH + 2 * MEMORY_MARGIN_X})`,
            height: `calc(var(--cell) * ${VIEW_HEIGHT + 2 * MEMORY_MARGIN_Y})`,
          }}
        >
          {memory.map(({ key, x, y, at }) => (
            <div
              key={key}
              data-memory-cell
              className="absolute"
              style={{
                ...cellPlacement(x + MEMORY_MARGIN_X, y + MEMORY_MARGIN_Y),
                // Perto da janela, quem escurece é a camada de luz; longe, a própria célula.
                opacity: nearWindow(x, y) ? 1 : PENUMBRA,
              }}
            >
              <Tile at={at} known={known} />
            </div>
          ))}
        </div>

        <div
          role="grid"
          aria-label="Caverna"
          className="relative grid h-full w-full"
          style={{ gridTemplateColumns: `repeat(${VIEW_WIDTH}, minmax(0, 1fr))` }}
        >
          {view.rows.flatMap((row, y) =>
            Array.from(row).map((char, x) => {
              const at = { x: origin.x + x, y: origin.y + y };
              const state = visibility(at.x, at.y);
              const isSelf = x === CENTER_X && y === CENTER_Y;
              const other = others.find((visible) => visible.x === x && visible.y === y);
              const isBreaking = breaking.has(`${x}-${y}`);
              return (
                <div
                  key={`${x}-${y}`}
                  data-cell={char}
                  data-x={x}
                  data-y={y}
                  data-map-x={at.x}
                  data-map-y={at.y}
                  data-vis={state}
                  data-memory={state === "explorado" ? known(at.x, at.y) : undefined}
                  data-light={state === "visivel" ? lightLevel(x - CENTER_X, y - CENTER_Y).toFixed(2) : undefined}
                  data-breaking={isBreaking ? "true" : undefined}
                  className={`relative flex aspect-square items-center justify-center ${isBreaking ? "cell-breaking" : ""}`}
                >
                  {state !== "desconhecido" && <Tile at={at} known={known} cracked={cracked.has(`${x}-${y}`)} />}
                  {isBreaking && <WallDebris />}
                  {charges.has(`${x}-${y}`) && <C4Sprite />}
                  {isSelf && <PlayerSprite sprite={view.self} self />}
                  {other && <PlayerSprite sprite={other} />}
                  {view.projectiles
                    .filter((projectile) => Math.floor(projectile.x) === x && Math.floor(projectile.y) === y)
                    .map((projectile, index) => (
                      <ProjectileSprite
                        key={index}
                        projectile={projectile}
                        offsetX={projectile.x - x}
                        offsetY={projectile.y - y}
                      />
                    ))}
                </div>
              );
            }),
          )}
        </div>

        {/* Sombra da visão: uma célula por quadrado, desfocada para a borda ficar suave. */}
        <svg
          data-light-layer
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          viewBox={`${-LIGHT_MARGIN} ${-LIGHT_MARGIN} ${VIEW_WIDTH + 2 * LIGHT_MARGIN} ${VIEW_HEIGHT + 2 * LIGHT_MARGIN}`}
          style={{
            left: `calc(var(--cell) * ${-LIGHT_MARGIN})`,
            top: `calc(var(--cell) * ${-LIGHT_MARGIN})`,
            width: `calc(var(--cell) * ${VIEW_WIDTH + 2 * LIGHT_MARGIN})`,
            height: `calc(var(--cell) * ${VIEW_HEIGHT + 2 * LIGHT_MARGIN})`,
          }}
        >
          <defs>
            <filter id="cave-light-blur" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feGaussianBlur stdDeviation="0.45" />
            </filter>
          </defs>
          <g filter="url(#cave-light-blur)">
            {shadows.map(({ x, y, alpha }) => (
              <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill="#0b0710" opacity={alpha} />
            ))}
          </g>
        </svg>
    </>
  );
});
