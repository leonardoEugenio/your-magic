"use client";

import { useEffect, useReducer, useState, type CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import type { SkinId } from "@/app/game/skins";
import { artOf, SKIN_SCALE } from "@/app/lib/skin-art";
import { preloadSkin, skinBodySheet } from "@/app/lib/skin-sheets";
import { heroSheet, type Team } from "@/app/lib/sprites";

// O boneco de uma skin nas telas do menu (a sala, a janela de skins): parado respirando ou andando para a direita.
// As folhas das skins novas vêm sob demanda (skin-art.ts), então o desenho aparece assim que elas chegam.

function useSkinLoaded(skin: SkinId, team: Team) {
  const [, refresh] = useReducer((count: number) => count + 1, 0);
  useEffect(() => {
    let alive = true;
    void preloadSkin(skin, team).then(() => alive && refresh());
    return () => {
      alive = false;
    };
  }, [skin, team]);
}

// Quadro atual da animação: passa para o próximo depois de `durations[quadro]` segundos.
function useFrameIndex(durations: number[]): number {
  const [index, setIndex] = useState(0);
  const key = durations.join();
  useEffect(() => {
    let current = 0;
    let timer = 0;
    const step = () => {
      timer = window.setTimeout(() => {
        current = (current + 1) % durations.length;
        setIndex(current);
        step();
      }, durations[current] * 1000);
    };
    step();
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  // A lista pode encolher (parado → andando) antes do próximo passo: o resto da divisão mantém o quadro válido.
  return index % durations.length;
}

type PreviewProps = { skin: SkinId; team: Team; walking?: "left" | "right" | null; unit?: string; className?: string; style?: CSSProperties };

// `unit`: quanto vale um pixel da arte do aventureiro na tela (CSS); a skin nova é desenhada a 75% dele, como no jogo.
export function SkinPreview({ skin, team, walking = null, unit = "var(--px)", className = "", style }: PreviewProps) {
  useSkinLoaded(skin, team);
  const art = artOf(skin);
  const idle = art ? art.idle : [0.5, 0.5];
  const walkCount = art ? art.walkFrames : 4;
  const walkSeconds = art ? 1 / art.walkFps : 0.125;
  const index = useFrameIndex(walking ? Array(walkCount).fill(walkSeconds) : idle);
  const side = walking === "left" ? "esquerda" : "direita";
  const frame = walking ? `${side}-andar-${index}` : `baixo-parado-${index}`;
  const sheet = art ? skinBodySheet(art, team) : heroSheet(team);
  const whole = sheet.frames[frame];
  if (!whole) return null;
  const scale = art ? SKIN_SCALE : 1;
  return <ItemIcon frame={frame} sheet={sheet} className={`shrink-0 ${className}`} style={{ width: `calc(${unit} * ${whole.w * scale})`, height: `calc(${unit} * ${whole.h * scale})`, ...style }} />;
}

// Rosto (o alto do quadro de frente): o retrato de cada jogador na lista do time.
export function SkinFace({ skin, team, className = "" }: { skin: SkinId; team: Team; className?: string }) {
  useSkinLoaded(skin, team);
  const art = artOf(skin);
  if (!art) return <ItemIcon frame="baixo-parado-0" sheet={heroSheet(team)} crop={{ x: 0, y: 1, w: 16, h: 13 }} className={className} />;
  const sheet = skinBodySheet(art, team);
  const whole = sheet.frames["baixo-parado-0"];
  if (!whole) return <span className={className} />;
  return <ItemIcon frame="baixo-parado-0" sheet={sheet} crop={{ x: (whole.w - 22) / 2, y: 0, w: 22, h: 16 }} className={className} />;
}
