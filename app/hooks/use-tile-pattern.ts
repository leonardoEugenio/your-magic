"use client";

import { useEffect, useState } from "react";
import { loadSheet, type Sheet } from "@/app/lib/sprites";

const cache = new Map<string, string>();

// Monta, com os ladrilhos do mapa (pixel por pixel), uma imagem que se repete
// como fundo: `rows` diz quais quadros da folha entram em cada linha. Devolve
// o endereço da imagem, ou undefined enquanto a arte não carregou.
export function useTilePattern(sheet: Sheet, rows: string[][]): string | undefined {
  // Espera só a folha usada (não a arte inteira do jogo).
  const [ready, setReady] = useState(() => sheet.image !== null);
  useEffect(() => {
    let alive = true;
    void loadSheet(sheet).then(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [sheet]);
  if (!ready || !sheet.image) return undefined;

  const key = `${sheet.url}|${rows.map((row) => row.join(",")).join(";")}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const first = sheet.frames[rows[0][0]];
  const canvas = document.createElement("canvas");
  canvas.width = first.w * rows[0].length;
  canvas.height = first.h * rows.length;
  const ctx = canvas.getContext("2d");
  if (!ctx) return undefined;
  rows.forEach((row, y) =>
    row.forEach((name, x) => {
      const frame = sheet.frames[name];
      ctx.drawImage(sheet.image as HTMLImageElement, frame.x, frame.y, frame.w, frame.h, x * first.w, y * first.h, first.w, first.h);
    }),
  );
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}
