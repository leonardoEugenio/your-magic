import { createElement, type ReactNode } from "react";
import { tileArt, type ArtNode, type TileArtProps } from "@/app/lib/tile-art";

export type { TileKind } from "@/app/lib/tile-art";

// Desenho de uma célula da caverna em SVG. A arte em si mora em
// app/lib/tile-art.ts (a mesma que o PixiJS pinta na textura do mapa).
export function CaveTile(props: TileArtProps) {
  return (
    <svg
      data-tile={props.kind}
      viewBox="0 0 16 16"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {tileArt(props).map(toSvg)}
    </svg>
  );
}

function toSvg(node: ArtNode, key: number): ReactNode {
  if (node.tag === "g") return createElement("g", { key, ...node.attrs }, node.children.map(toSvg));
  return createElement(node.tag, { key, ...node.attrs });
}
