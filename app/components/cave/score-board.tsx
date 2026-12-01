"use client";

import { useEffect, useRef, useState } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

type Side = "vermelho" | "azul";

// Quanto tempo o lado que pontuou fica comemorando (AC-434).
const CELEBRATE_MS = 1200;

// be42/be44: placar do pique bandeira no alto da área do jogo, em pixel art
// (folha hud/placar): placa de pedra, bandeira de cada time e os números em
// dígitos de pixel art. Embaixo, quantas bandeiras vencem a partida.
export function ScoreBoard({ view }: { view: PlayerView }) {
  const score = view.score;
  const scored = useScoredSides(score ? { vermelho: score.vermelho, azul: score.azul } : null);
  if (!score || view.match) return null;
  // be44: placa grande (arte × 3) e, embaixo dela, quantas bandeiras vencem (pedido do usuário).
  return (
    <div
      role="status"
      aria-label={`Placar: Vermelho ${score.vermelho}, Azul ${score.azul}, vence com ${score.target}`}
      className="flex flex-col items-center gap-1 text-white"
    >
      <p className="relative flex h-[66px] items-center gap-2 px-5">
        <PlateBackground />
        <ScoreSide side="vermelho" value={score.vermelho} scored={scored.includes("vermelho")} />
        <ItemIcon sheet={SHEETS.hudPlacar} frame="vezes" className="relative h-[51px] w-9" />
        <ScoreSide side="azul" value={score.azul} scored={scored.includes("azul")} />
      </p>
      <span className="border-2 border-[#33243f] bg-[#1c1326]/85 px-2 py-0.5 text-sm font-bold text-violet-200 [text-shadow:1px_1px_0_#000]">
        Vence com {score.target}
      </span>
    </div>
  );
}

// Placa de pedra em 3 partes: pontas de 6 px da arte e o meio esticado (× 3 na tela).
function PlateBackground() {
  return (
    <span aria-hidden="true" className="absolute inset-0 flex">
      <ItemIcon sheet={SHEETS.hudPlacar} frame="placa-esq" className="h-[66px] w-[18px] shrink-0" />
      <ItemIcon sheet={SHEETS.hudPlacar} frame="placa-meio" className="h-[66px] flex-1" />
      <ItemIcon sheet={SHEETS.hudPlacar} frame="placa-dir" className="h-[66px] w-[18px] shrink-0" />
    </span>
  );
}

// Um lado do placar: bandeira do time e o número. O vermelho fica à esquerda
// (bandeira, número) e o azul à direita (número, bandeira).
function ScoreSide({ side, value, scored }: { side: Side; value: number; scored: boolean }) {
  const flag = <ItemIcon sheet={SHEETS.hudPlacar} frame={`bandeira-${side}`} className="h-12 w-[42px]" />;
  return (
    <span data-side={side} data-scored={scored ? side : undefined} className={`relative flex items-center gap-2 ${scored ? "score-pop" : ""}`}>
      {side === "vermelho" && flag}
      <Digits value={value} />
      {side === "azul" && flag}
      {scored && <Celebration />}
    </span>
  );
}

function Digits({ value }: { value: number }) {
  return (
    <span className="flex">
      {String(value)
        .split("")
        .map((digit, index) => (
          <ItemIcon key={index} sheet={SHEETS.hudPlacar} frame={`digito-${digit}`} className="h-[51px] w-9" />
        ))}
    </span>
  );
}

// "+1" subindo e duas estrelas piscando em volta do lado que pontuou.
function Celebration() {
  return (
    <>
      <span data-score-plus className="score-plus pointer-events-none absolute -top-6 left-1/2 flex -translate-x-1/2">
        <ItemIcon sheet={SHEETS.hudPlacar} frame="mais" className="h-[17px] w-3" />
        <ItemIcon sheet={SHEETS.hudPlacar} frame="digito-1" className="h-[17px] w-3" />
      </span>
      <ItemIcon sheet={SHEETS.hudPlacar} frame="estrela" className="score-star pointer-events-none absolute -left-2 -top-2 h-[22px] w-[22px]" />
      <ItemIcon sheet={SHEETS.hudPlacar} frame="estrela" className="score-star pointer-events-none absolute -bottom-2 -right-2 h-[22px] w-[22px]" />
    </>
  );
}

// Lados cujo número acabou de subir, por CELEBRATE_MS. Guarda o placar anterior, e
// a primeira renderização (sem placar anterior) não comemora.
function useScoredSides(score: Record<Side, number> | null): Side[] {
  const [scored, setScored] = useState<Side[]>([]);
  const previous = useRef<Record<Side, number> | null>(null);
  // Um timer por lado: se o outro time pontuar no meio, cada um termina no seu tempo.
  const timers = useRef<Partial<Record<Side, ReturnType<typeof setTimeout>>>>({});
  const vermelho = score?.vermelho;
  const azul = score?.azul;

  useEffect(() => {
    const before = previous.current;
    previous.current = vermelho === undefined || azul === undefined ? null : { vermelho, azul };
    if (!before || !previous.current) return;
    const now = previous.current;
    for (const side of ["vermelho", "azul"] as const) {
      if (now[side] <= before[side]) continue;
      clearTimeout(timers.current[side]);
      setScored((current) => (current.includes(side) ? current : [...current, side]));
      timers.current[side] = setTimeout(() => setScored((current) => current.filter((s) => s !== side)), CELEBRATE_MS);
    }
  }, [vermelho, azul]);

  useEffect(() => {
    const pending = timers.current;
    return () => Object.values(pending).forEach(clearTimeout);
  }, []);

  return scored;
}
