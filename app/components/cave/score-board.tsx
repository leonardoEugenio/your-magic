"use client";

import type { PlayerView } from "@/app/types/cave";

// be42: placar do pique bandeira no alto da área do jogo. Bandeiras capturadas por
// cada time e quantas vencem a partida (a meta escolhida ao criar a sala).
export function ScoreBoard({ view }: { view: PlayerView }) {
  const score = view.score;
  if (!score || view.match) return null;
  return (
    <p
      role="status"
      aria-label={`Placar: Vermelho ${score.vermelho}, Azul ${score.azul}, vence com ${score.target}`}
      className="flex items-center gap-2 border-4 border-[#3b2a4f] bg-[#1c1326]/85 px-3 py-0.5 text-sm font-bold text-white"
    >
      <span className="text-red-300">Vermelho</span>
      <span className="font-mono text-lg font-black">
        {score.vermelho} × {score.azul}
      </span>
      <span className="text-sky-300">Azul</span>
      <span className="text-xs text-violet-300">· vence com {score.target}</span>
    </p>
  );
}
