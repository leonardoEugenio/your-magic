"use client";

import { useEffect, useRef, useState } from "react";

// Quanto dura o tremor e a borda vermelha depois de levar dano (o mesmo tremor da explosão).
export const HURT_MS = 400;

// be22: a vida do próprio jogador caiu entre duas views → `count` sobe e
// `active` fica ligado por HURT_MS (um dano novo recomeça). A primeira view e
// vida que sobe (renascer) não disparam nada.
export function useHurtFlash(health: number): { active: boolean; count: number } {
  const previous = useRef(health);
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const dropped = health < previous.current;
    previous.current = health;
    if (!dropped) return;
    setCount((value) => value + 1);
    setActive(true);
  }, [health]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setActive(false), HURT_MS);
    return () => clearTimeout(timer);
  }, [active, count]);

  return { active, count };
}

// Classe do tremor do quadro: dano (cada dano novo troca o nome da animação,
// par/ímpar, para ela recomeçar do zero) ou explosão de C4 perto.
export function shakeClass(hurt: { active: boolean; count: number }, exploding: boolean): string {
  if (hurt.active) return hurt.count % 2 ? "screen-shake" : "screen-shake-again";
  return exploding ? "screen-shake" : "";
}
