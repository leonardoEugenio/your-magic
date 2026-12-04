"use client";

import { useEffect, useRef } from "react";
import { loadSheet, posesSheet, type Team } from "@/app/lib/sprites";

// Boneco numa pose de vitória ou derrota, da folha de poses do time (quadros de
// 24 por 30), alternando os 2 quadros dela a 4 por segundo, ampliado sem borrar.

const SCALE = 5;
const W = 24;
const H = 30;
const FRAME_MS = 250;

export function PoseSprite({ team, kind, pose, delay = 0 }: { team: Team; kind: "vitoria" | "derrota"; pose: number; delay?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      const ctx = canvas.current?.getContext("2d");
      const sheet = posesSheet(team);
      const rect = sheet.frames[`${kind}-${pose}-${frame}`];
      if (!ctx || !sheet.image || !rect) return;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, W * SCALE, H * SCALE);
      ctx.drawImage(sheet.image, rect.x, rect.y, rect.w, rect.h, 0, 0, W * SCALE, H * SCALE);
    };
    void loadSheet(posesSheet(team)).then(draw);
    // Cada boneco começa num tempo diferente: o time não pisca todo junto.
    let timer = 0;
    const start = window.setTimeout(() => {
      timer = window.setInterval(() => {
        frame = (frame + 1) % 2;
        draw();
      }, FRAME_MS);
    }, delay);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(timer);
    };
  }, [team, kind, pose, delay]);

  return <canvas ref={canvas} width={W * SCALE} height={H * SCALE} aria-hidden="true" className="h-auto w-24 sm:w-28" style={{ imageRendering: "pixelated" }} />;
}

// Pose "aleatória" de cada jogador, a mesma do começo ao fim da tela (vem do nome e da partida).
export function poseOf(username: string, seed: string): number {
  let hash = 7;
  for (const char of `${username}|${seed}`) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 10;
}
