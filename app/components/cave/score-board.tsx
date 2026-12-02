"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

type Side = "vermelho" | "azul";

// Quanto tempo o lado que pontuou fica comemorando (AC-434).
const CELEBRATE_MS = 1200;

// be42/be44: placar do pique bandeira no alto da área do jogo, em pixel art (folha hud/placar,
// arte/hud/placar.mjs, desenhada pela imagem de referência do usuário). A peça inteira (`placa`) é fixa:
// estandartes, caixas dos números, espadas e a plaquinha pendurada. Por cima, em HTML: os números (um
// dígito de pixel art por algarismo, claro na cor do time) e o "Vence com N" na plaquinha.

// Tamanho da arte e onde o HTML encaixa nela, em pixels da arte (ver o cabeçalho do placar.mjs).
const ART = { w: 176, h: 56 };
const BOXES: Record<Side, { x: number; y: number; w: number; h: number }> = {
  vermelho: { x: 42, y: 16, w: 28, h: 18 },
  azul: { x: 106, y: 16, w: 28, h: 18 },
};
const LABEL = { x: 54, y: 43, w: 68, h: 10 };

// Um pixel da arte vale 2 px de tela (1 px em tela estreita, para não cobrir as pílulas do topo).
const px = (n: number) => `calc(var(--px) * ${n})`;
const area = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }): CSSProperties => ({ left: px(x), top: px(y), width: px(w), height: px(h) });

export function ScoreBoard({ view }: { view: PlayerView }) {
  const score = view.score;
  const scored = useScoredSides(score ? { vermelho: score.vermelho, azul: score.azul } : null);
  if (!score || view.match) return null;
  return (
    <div
      role="status"
      aria-label={`Placar: Vermelho ${score.vermelho}, Azul ${score.azul}, vence com ${score.target}`}
      className="relative shrink-0 [--px:1px] md:[--px:2px]"
      style={{ width: px(ART.w), height: px(ART.h) }}
    >
      <ItemIcon sheet={SHEETS.hudPlacar} frame="placa" className="absolute inset-0 h-full w-full" />
      <ScoreSide side="vermelho" value={score.vermelho} scored={scored.includes("vermelho")} />
      <ScoreSide side="azul" value={score.azul} scored={scored.includes("azul")} />
      <span
        className="absolute flex items-center justify-center whitespace-nowrap font-bold leading-none text-[#f3e8ff] [text-shadow:2px_2px_0_#0e0914]"
        style={{ ...area(LABEL), fontSize: px(7) }}
      >
        Vence com&nbsp;<span className="text-cave-gold">{score.target}</span>
      </span>
    </div>
  );
}

// O número de um time, centrado na caixa dele.
function ScoreSide({ side, value, scored }: { side: Side; value: number; scored: boolean }) {
  return (
    <span data-side={side} data-scored={scored ? side : undefined} className={`absolute flex items-center justify-center ${scored ? "score-pop" : ""}`} style={area(BOXES[side])}>
      {String(value)
        .split("")
        .map((digit, index) => (
          <ItemIcon key={index} sheet={SHEETS.hudPlacar} frame={`digito-${side}-${digit}`} className="shrink-0" style={{ width: px(12), height: px(17) }} />
        ))}
      {scored && <Celebration />}
    </span>
  );
}

// "+1" subindo e duas estrelas piscando em volta do lado que pontuou.
function Celebration() {
  return (
    <>
      <span data-score-plus className="score-plus pointer-events-none absolute left-1/2 flex -translate-x-1/2" style={{ top: px(-14) }}>
        <ItemIcon sheet={SHEETS.hudPlacar} frame="mais" style={{ width: px(12), height: px(17) }} />
        <ItemIcon sheet={SHEETS.hudPlacar} frame="digito-1" style={{ width: px(12), height: px(17) }} />
      </span>
      <ItemIcon sheet={SHEETS.hudPlacar} frame="estrela" className="score-star pointer-events-none absolute" style={{ left: px(-6), top: px(-6), width: px(11), height: px(11) }} />
      <ItemIcon sheet={SHEETS.hudPlacar} frame="estrela" className="score-star pointer-events-none absolute" style={{ right: px(-6), bottom: px(-6), width: px(11), height: px(11) }} />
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
