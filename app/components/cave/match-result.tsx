"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { PoseSprite, poseOf } from "@/app/components/cave/pose-sprite";
import type { PlayerView } from "@/app/types/cave";
import type { Team } from "@/app/types/room";

// Fim da partida (pique bandeira). Depois do confete do ponto, a tela de VITÓRIA
// (raios dourados girando e confete caindo) ou de DERROTA (chuva fria), com o
// seu time em fila: cada jogador num boneco fazendo uma pose (das 10 de cada) e o
// nome embaixo. Quem fez o ponto ganha uma estrela. Embaixo, a próxima partida.

type Match = NonNullable<PlayerView["match"]>;

// Espera do confete do ponto antes da tela aparecer.
const SHOW_AFTER_MS = 1600;
const TEAM_NAME: Record<Team, string> = { vermelho: "Time Vermelho", azul: "Time Azul" };
const PIECES = Array.from({ length: 36 }, (_, i) => i);

export function MatchResult({ match, team }: { match: Match; team: Team }) {
  const [shown, setShown] = useState(false);
  // Durante a tela o servidor quase não manda nada: a contagem corre aqui, a partir do que ele disse.
  const [endsAt] = useState(() => Date.now() + match.restartMs);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), SHOW_AFTER_MS);
    const clock = window.setInterval(() => setNow(Date.now()), 250);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(clock);
    };
  }, []);
  if (!shown) return null;

  const won = match.winner === team;
  const kind = won ? "vitoria" : "derrota";
  const mates = match.players.filter((player) => player.team === team);
  const rivals = match.players.filter((player) => player.team !== team);
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));

  return (
    <section role="dialog" aria-label={won ? "Vitória" : "Derrota"} className={`match-result fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 overflow-hidden p-4 text-center ${won ? "match-won" : "match-lost"}`}>
      <Weather won={won} />
      <p className="relative text-xs font-bold uppercase tracking-[0.4em] text-white/80">{TEAM_NAME[team]}</p>
      <h2 className={`match-title relative text-6xl font-black uppercase tracking-widest sm:text-8xl ${won ? "text-[#fde68a]" : "text-[#9fb4d8]"}`}>{won ? "Vitória!" : "Derrota"}</h2>
      <p className="relative text-sm text-white/90 sm:text-base">
        <span className="font-bold text-[#fde68a]">★ {match.scorer}</span> levou a bandeira inimiga para dentro da casa do {TEAM_NAME[match.winner]}.
      </p>
      <ol aria-label="Seu time" className="relative flex flex-wrap items-end justify-center gap-3 sm:gap-6">
        {mates.map((player, index) => (
          <li key={player.username} className="match-player flex flex-col items-center" style={{ animationDelay: `${index * 120}ms` } as CSSProperties}>
            <PoseSprite team={team} kind={kind} pose={poseOf(player.username, match.scorer)} delay={index * 90} />
            <span className={`mt-1 border-2 px-2 py-0.5 text-sm font-bold ${won ? "border-[#fbbf24] bg-[#3b2a1a]/80 text-[#fde68a]" : "border-[#4a5a80] bg-[#141c2e]/80 text-[#c8d4f0]"}`}>
              {player.username === match.scorer ? `★ ${player.username}` : player.username}
            </span>
          </li>
        ))}
      </ol>
      {rivals.length > 0 && <p className="relative text-xs text-white/60">Contra: {rivals.map((player) => player.username).join(", ")}</p>}
      <p className="relative mt-2 border-2 border-white/30 bg-black/40 px-3 py-1 text-sm text-white">Nova partida em {seconds} s</p>
    </section>
  );
}

// Vitória: raios girando e confete caindo. Derrota: chuva fina e nuvens escuras.
function Weather({ won }: { won: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {won && <div className="match-rays absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2 -translate-y-1/2" />}
      {PIECES.map((i) => (
        <span
          key={i}
          className={won ? "match-confetti" : "match-rain"}
          style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 173) % 2400}ms`, animationDuration: `${won ? 2600 + (i % 5) * 400 : 900 + (i % 4) * 200}ms`, background: won ? ["#fde68a", "#f97316", "#ef4444", "#8cd4ff", "#ffffff"][i % 5] : undefined } as CSSProperties}
        />
      ))}
    </div>
  );
}
