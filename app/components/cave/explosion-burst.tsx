"use client";

import { useEffect, useRef, useState } from "react";
import type { VisibleExplosion } from "@/app/types/cave";

// Explosão a até 5 células do jogador treme a tela por 400 ms (ASM-101).
// O desenho da explosão fica no PixiJS (app/lib/explosion-scene.ts).
export const SHAKE_DISTANCE = 5;
const SHAKE_MS = 400;

// Liga o tremor quando chega uma explosão nova perto do jogador (`center` =
// célula dele na view). Cada explosão só treme a tela uma vez.
export function useExplosionShake(explosions: readonly VisibleExplosion[], center: { x: number; y: number }): boolean {
  const [shaking, setShaking] = useState(false);
  const seen = useRef(new Set<number>());

  useEffect(() => {
    const fresh = explosions.filter((explosion) => !seen.current.has(explosion.id));
    for (const explosion of fresh) seen.current.add(explosion.id);
    const near = fresh.some((explosion) => Math.hypot(explosion.x - center.x, explosion.y - center.y) <= SHAKE_DISTANCE);
    if (!near) return;
    setShaking(true);
    const timer = setTimeout(() => setShaking(false), SHAKE_MS);
    return () => clearTimeout(timer);
  }, [explosions, center.x, center.y]);

  return shaking;
}
