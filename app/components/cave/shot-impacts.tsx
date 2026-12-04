"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { spriteFor } from "@/app/components/cave/projectile-sprite";
import sheet from "@/public/sprites/efeitos/impactos.json";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type VisibleProjectile } from "@/app/types/cave";

// Faísca onde o tiro bate (só aparência), em pixel art (folha efeitos/impactos, skill pixel-art).
// O servidor não avisa onde o tiro bateu: a tela vê que um tiro que estava à vista sumiu e
// solta a faísca no último lugar dele. Tiro que só saiu da janela não conta.
export const IMPACT_MS = 220;

const SHEET_URL = "/sprites/efeitos/impactos.png";
const TILE_PX = 16;
// Tiro perto da borda da janela: ele saiu de vista, não bateu em nada.
const EDGE = 1;

type ImpactKind = "bala" | "magia" | "flecha";
// `x`, `y`: células do MAPA (a faísca fica no lugar quando a câmera anda).
type Impact = { id: number; x: number; y: number; kind: ImpactKind };

const kindOf = (projectile: VisibleProjectile): ImpactKind => {
  const sprite = spriteFor(projectile);
  return sprite === "tiro" ? "magia" : sprite;
};

const inside = (shot: VisibleProjectile) => shot.x > EDGE && shot.y > EDGE && shot.x < VIEW_WIDTH - 1 - EDGE && shot.y < VIEW_HEIGHT - 1 - EDGE;

// Os tiros da view anterior que não estão mais nesta (e não saíram pela borda).
export function vanishedShots(previous: PlayerView, current: PlayerView): Impact[] {
  const alive = new Set(current.projectiles.map((shot) => shot.id));
  return previous.projectiles
    .filter((shot) => !alive.has(shot.id) && inside(shot))
    .map((shot) => ({ id: shot.id, x: previous.origin.x + shot.x, y: previous.origin.y + shot.y, kind: kindOf(shot) }));
}

function impactStyle(impact: Impact): CSSProperties {
  const first = sheet.frames[`impacto-${impact.kind}-0`].frame;
  const step = sheet.frames["impacto-bala-1"].frame.x - sheet.frames["impacto-bala-0"].frame.x;
  // 1 pixel da folha = `px` da tela (16 px da arte = 1 célula).
  const px = `calc(var(--cell) / ${TILE_PX})`;
  return {
    left: `calc(var(--cell) * ${impact.x})`,
    top: `calc(var(--cell) * ${impact.y})`,
    width: "var(--cell)",
    height: "var(--cell)",
    backgroundImage: `url(${SHEET_URL})`,
    backgroundSize: `calc(${px} * ${sheet.meta.size.w}) calc(${px} * ${sheet.meta.size.h})`,
    "--frame-from": `calc(${px} * ${-first.x})`,
    "--frame-to": `calc(${px} * ${-(first.x + step * 4)})`,
    "--frame-y": `calc(${px} * ${-first.y})`,
  } as CSSProperties;
}

export function ShotImpacts({ view }: { view: PlayerView }) {
  const previous = useRef(view);
  const [impacts, setImpacts] = useState<Impact[]>([]);
  // Um temporizador por leva de faíscas: uma leva nova não cancela o sumiço das anteriores.
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const fresh = vanishedShots(previous.current, view);
    previous.current = view;
    if (fresh.length === 0) return;
    setImpacts((current) => [...current, ...fresh]);
    const ids = new Set(fresh.map((impact) => impact.id));
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setImpacts((current) => current.filter((impact) => !ids.has(impact.id)));
    }, IMPACT_MS);
    timers.current.add(timer);
  }, [view]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  return impacts.map((impact) => <span key={impact.id} data-shot-impact={impact.kind} aria-hidden="true" className="shot-impact pointer-events-none absolute" style={impactStyle(impact)} />);
}
