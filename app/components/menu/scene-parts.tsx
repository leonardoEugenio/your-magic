"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { SkinPreview } from "@/app/components/menu/skin-sprite";
import { DEFAULT_SKIN, type SkinId } from "@/app/game/skins";
import { heroSheet, SHEETS, type Sheet, type Team } from "@/app/lib/sprites";

// Peças das cenas do menu (folha cenarios/menu, skill pixel-art). Tudo é medido em pixels da
// arte: a cena define `--px` (quanto vale um pixel da arte na tela) e cada peça ocupa o seu
// tamanho vezes isso, então a cena inteira cresce ou encolhe junto, sem borrar.

// Largura e altura de uma peça na tela, a partir do tamanho do quadro na folha.
export function pieceSize(sheet: Sheet, frame: string): CSSProperties {
  const { w, h } = sheet.frames[frame];
  return { width: `calc(var(--px) * ${w})`, height: `calc(var(--px) * ${h})` };
}

export function ScenePiece({ frame, sheet = SHEETS.cenariosMenu, className = "", style }: { frame: string; sheet?: Sheet; className?: string; style?: CSSProperties }) {
  return <ItemIcon frame={frame} sheet={sheet} className={`shrink-0 ${className}`} style={{ ...pieceSize(sheet, frame), ...style }} />;
}

// Um número que anda de 0 a `count - 1` e volta ao começo, um passo a cada `ms`.
export function useFrameLoop(count: number, ms: number): number {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setFrame((current) => (current + 1) % count), ms);
    return () => window.clearInterval(timer);
  }, [count, ms]);
  return frame;
}

// Tocha de parede: 4 quadros da chama. `offset` desencontra uma tocha da outra.
export function Torch({ offset = 0, className = "" }: { offset?: number; className?: string }) {
  const frame = useFrameLoop(4, 140);
  return <ScenePiece frame={`tocha-${(frame + offset) % 4}`} className={className} />;
}

const WALK_MS = 125;
const IDLE_MS = 500;

// O boneco do jogador na cena, na cor do time. `walking`: para que lado ele está andando
// (os 4 quadros de andar); parado, ele olha para a tela e respira.
export function SceneHero({ team, walking, skin = DEFAULT_SKIN, className = "", style }: { team: Team; walking: "left" | "right" | null; skin?: SkinId; className?: string; style?: CSSProperties }) {
  if (skin !== DEFAULT_SKIN) return <SkinPreview skin={skin} team={team} walking={walking} className={className} style={style} />;
  return <AdventurerHero team={team} walking={walking} className={className} style={style} />;
}

function AdventurerHero({ team, walking, className = "", style }: { team: Team; walking: "left" | "right" | null; className?: string; style?: CSSProperties }) {
  const step = useFrameLoop(4, walking ? WALK_MS : IDLE_MS);
  const sheet = heroSheet(team);
  const side = walking === "left" ? "esquerda" : "direita";
  const frame = walking ? `${side}-andar-${step}` : `baixo-parado-${step % 2}`;
  return <ScenePiece frame={frame} sheet={sheet} className={className} style={style} />;
}

// Rosto do boneco (o alto do quadro de frente): o retrato de cada jogador na lista do time.
export function HeroFace({ team, className = "" }: { team: Team; className?: string }) {
  return <ItemIcon frame="baixo-parado-0" sheet={heroSheet(team)} crop={{ x: 0, y: 1, w: 16, h: 13 }} className={className} />;
}
