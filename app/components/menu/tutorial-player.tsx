"use client";

import { useEffect, useState } from "react";
import { TutorialArena } from "@/app/components/menu/tutorial-arena";
import { DEFAULT_STEP_MS, type Scene } from "@/app/lib/tutorial/script";

// Toca uma cena: a janela do jogo com o balão e os botões. Os passos avançam sozinhos
// e voltam ao começo; quem pede menos movimento ao sistema começa com a cena pausada.

const prefersStill = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const BUTTON = "menu-button bg-[#3b2a4f] px-3 py-1 text-sm font-black text-violet-100";

export function TutorialPlayer({ scene }: { scene: Scene }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersStill());
  const total = scene.steps.length;
  const step = scene.steps[index];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % total), step.ms ?? DEFAULT_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [playing, index, step, total]);

  const go = (delta: number) => {
    setPlaying(false);
    setIndex((index + delta + total) % total);
  };

  return (
    <div className="flex flex-col gap-1">
      <TutorialArena key={index} scene={scene} step={step} />
      <div className="flex items-center justify-center gap-3 pt-1">
        <button type="button" aria-label="Passo anterior" onClick={() => go(-1)} className={BUTTON}>◀</button>
        <button type="button" aria-label={playing ? "Pausar" : "Tocar"} onClick={() => setPlaying(!playing)} className={BUTTON}>{playing ? "❚❚" : "▶"}</button>
        <button type="button" aria-label="Próximo passo" onClick={() => go(1)} className={BUTTON}>▶▶</button>
        <span data-tutorial-step className="text-xs font-bold text-violet-300">passo {index + 1} de {total}</span>
      </div>
    </div>
  );
}
