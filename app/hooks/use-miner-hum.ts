"use client";

import { useEffect } from "react";
import { updateLoopSound } from "@/app/lib/sound-player";
import type { MinerHum } from "@/app/types/cave";

// be34: o zumbido da mineradora toca em loop enquanto a view o traz; a cada view o volume e o
// lado seguem a distância e a direção. Some da view (ou a tela fecha) → para.
export function useMinerHum(hum: MinerHum | undefined): void {
  const dx = hum?.dx;
  const dy = hum?.dy;
  useEffect(() => {
    updateLoopSound("mineradora-ligada", dx === undefined || dy === undefined ? undefined : { dx, dy });
  }, [dx, dy]);
  useEffect(() => () => updateLoopSound("mineradora-ligada", undefined), []);
}
