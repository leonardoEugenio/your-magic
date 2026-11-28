"use client";

import { memo, type ComponentProps, type CSSProperties } from "react";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { ProjectileSprite } from "@/app/components/cave/projectile-sprite";
import { WallDebris } from "@/app/components/cave/wall-debris";
import { useExplored } from "@/app/hooks/use-explored";
import { C4Sprite } from "@/app/components/cave/c4-sprite";
import { ExplosionBurst } from "@/app/components/cave/explosion-burst";
import { CaveLightLayer, LIGHT_MARGIN } from "@/app/components/cave/cave-light-layer";
import { lightLevel, PENUMBRA } from "@/app/lib/cave-light";
import { knowledge, Tile } from "@/app/components/cave/known-tile";
import { cellKey } from "@/app/lib/explored";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type Position } from "@/app/types/cave";

// Mundo da caverna (be13): cada bloco fica parado na sua posição do MAPA, e
// quem anda é a câmera. Um passo só muda o deslocamento da câmera, que desliza
// com uma transição CSS — se outro passo chega no meio do caminho, ela segue
// da posição em que está, sem voltar. Os blocos nunca são desenhados de novo
// por causa de um passo.

export const SLIDE_MS = 100;
export const CENTER_X = Math.floor(VIEW_WIDTH / 2);
export const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
// Quantas células lembradas desenhar em volta da janela: o bastante para a
// caverna chegar às bordas da tela, inclusive no celular em pé.
const MEMORY_MARGIN_X = 16;
const MEMORY_MARGIN_Y = 20;

// Tamanhos e posições em múltiplos do tamanho da célula (--cell).
const cells = (n: number) => `calc(var(--cell) * ${n})`;

export function cellPlacement(x: number, y: number): CSSProperties {
  return { left: cells(x), top: cells(y), width: "var(--cell)", height: "var(--cell)" };
}

// Caixa posicionada em (x, y) do mapa cujo conteúdo usa coordenadas do mapa:
// a caixa muda de lugar a cada passo, o conteúdo não.
type MapBoxProps = { at: Position; width: number; height: number } & Omit<ComponentProps<"div">, "style">;

function MapBox({ at, width, height, children, ...rest }: MapBoxProps) {
  return (
    <div {...rest} style={{ position: "absolute", left: cells(at.x), top: cells(at.y), width: cells(width), height: cells(height) }}>
      <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${cells(-at.x)}, ${cells(-at.y)})` }}>{children}</div>
    </div>
  );
}

type CaveWorldProps = { view: PlayerView; username: string; breaking: readonly string[]; slide: boolean; shadow: boolean };

// Memória, janela de visão (com os projéteis), outros jogadores e luz. Não recebe a
// mira: mexer o mouse não redesenha nada daqui.
export const CaveWorld = memo(function CaveWorld({ view, username, breaking: breakingList, slide, shadow }: CaveWorldProps) {
  const breaking = new Set(breakingList);
  const cracked = new Set(view.cracks.map((crack) => `${crack.x}-${crack.y}`));
  const charges = new Set((view.charges ?? []).map((charge) => `${charge.x}-${charge.y}`));
  const explored = useExplored(view);
  const { known, visibility } = knowledge(view, explored);
  const { origin } = view;
  const others = view.players.filter((visible) => visible.username !== username);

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

  const camera: CSSProperties = {
    transform: `translate(${cells(-origin.x)}, ${cells(-origin.y)})`,
    transition: slide ? `transform ${SLIDE_MS}ms linear` : "none",
  };

  return (
    <>
      <div data-cave-camera className="absolute left-0 top-0 h-full w-full will-change-transform" style={camera}>
        <MapBox
          at={{ x: origin.x - MEMORY_MARGIN_X, y: origin.y - MEMORY_MARGIN_Y }}
          width={VIEW_WIDTH + 2 * MEMORY_MARGIN_X}
          height={VIEW_HEIGHT + 2 * MEMORY_MARGIN_Y}
          data-cave-memory
          aria-hidden="true"
          className="pointer-events-none"
        >
          {memory.map(({ key, x, y, at }) => (
            <div
              key={key}
              data-memory-cell
              className="absolute"
              // Perto da janela, quem escurece é a camada de luz; longe, a própria
              // célula. Sem sombra, nada escurece.
              style={{ ...cellPlacement(at.x, at.y), opacity: !shadow || nearWindow(x, y) ? 1 : PENUMBRA }}
            >
              <Tile at={at} known={known} />
            </div>
          ))}
        </MapBox>

        <MapBox at={origin} width={VIEW_WIDTH} height={VIEW_HEIGHT} role="grid" aria-label="Caverna">
          {view.rows.flatMap((row, y) =>
            Array.from(row).map((char, x) => {
              const at = { x: origin.x + x, y: origin.y + y };
              const state = visibility(at.x, at.y);
              const isBreaking = breaking.has(`${x}-${y}`);
              return (
                <div
                  key={cellKey(at.x, at.y)}
                  data-cell={char}
                  data-x={x}
                  data-y={y}
                  data-map-x={at.x}
                  data-map-y={at.y}
                  data-vis={state}
                  data-memory={state === "explorado" ? known(at.x, at.y) : undefined}
                  data-light={state === "visivel" ? lightLevel(x - CENTER_X, y - CENTER_Y).toFixed(2) : undefined}
                  data-breaking={isBreaking ? "true" : undefined}
                  className={`absolute ${isBreaking ? "cell-breaking" : ""}`}
                  style={cellPlacement(at.x, at.y)}
                >
                  {state !== "desconhecido" && <Tile at={at} known={known} cracked={cracked.has(`${x}-${y}`)} />}
                  {isBreaking && <WallDebris />}
                  {charges.has(`${x}-${y}`) && <C4Sprite />}
                  {view.projectiles
                    .filter((projectile) => Math.floor(projectile.x) === x && Math.floor(projectile.y) === y)
                    .map((projectile, index) => (
                      <ProjectileSprite key={index} projectile={projectile} offsetX={projectile.x - x} offsetY={projectile.y - y} />
                    ))}
                </div>
              );
            }),
          )}
        </MapBox>

        {/* Outros jogadores: cada um desliza de uma célula para a outra. */}
        {others.map((other) => (
          <div
            key={other.username}
            data-sprite-of={other.username}
            className="pointer-events-none absolute left-0 top-0"
            style={{
              width: "var(--cell)",
              height: "var(--cell)",
              transform: `translate(${cells(origin.x + other.x)}, ${cells(origin.y + other.y)})`,
              transition: slide ? `transform ${SLIDE_MS}ms linear` : "none",
            }}
          >
            <PlayerSprite sprite={other} />
          </div>
        ))}

        {/* Explosões de C4: a chave é o id, então cada uma anima uma vez só. */}
        {(view.explosions ?? []).map((explosion) => (
          <ExplosionBurst key={explosion.id} explosion={explosion} left={origin.x + explosion.x} top={origin.y + explosion.y} />
        ))}
      </div>

      {shadow && <CaveLightLayer visibility={(x, y) => visibility(origin.x + x, origin.y + y)} />}
    </>
  );
});
