import type { CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { HIGHLIGHT, KeyedText, type HighlightTone } from "@/app/components/cave/highlight";
import { SHEETS } from "@/app/lib/sprites";
import type { Position } from "@/app/types/cave";

// be44 (AC-439, AC-449): balão de pergaminho em pixel art (folha hud/balao) com o convite da tecla,
// preso ao mapa em cima do que se vai usar. Um pixel da arte vale 3 px de tela.
const PX = 3;
const cells = (n: number) => `calc(var(--cell) * ${n})`;
// O rabo para um pouco acima do alvo: o nome de quem está colado nele (em cima da cabeça) continua à mostra.
const LIFT = 0.6;

// Contorno grosso na cor do tipo seguindo o desenho (balão e rabo) e o brilho em volta.
function outline(tone: HighlightTone): CSSProperties {
  const { frame, glow } = HIGHLIGHT[tone];
  const edge = [`${PX}px 0`, `-${PX}px 0`, `0 ${PX}px`, `0 -${PX}px`].map((offset) => `drop-shadow(${offset} 0 ${frame})`).join(" ");
  return { filter: `${edge} drop-shadow(0 0 10px ${glow})`, "--help-glow": glow } as CSSProperties;
}

// O pergaminho em 3 partes (pontas de 6 px da arte e o meio esticado) com o texto e a tecla dourada.
function Parchment({ text }: { text: string }) {
  return (
    <div className="relative flex items-center" style={{ height: 20 * PX, paddingInline: 7 * PX }}>
      <span aria-hidden="true" className="absolute inset-0 flex">
        <ItemIcon sheet={SHEETS.hudBalao} frame="balao-esq" className="h-full shrink-0" style={{ width: 6 * PX }} />
        <ItemIcon sheet={SHEETS.hudBalao} frame="balao-meio" className="h-full flex-1" />
        <ItemIcon sheet={SHEETS.hudBalao} frame="balao-dir" className="h-full shrink-0" style={{ width: 6 * PX }} />
      </span>
      <span className="relative whitespace-nowrap text-lg font-black text-[#3b2410] sm:text-xl" style={{ textShadow: "0 1px 0 #fff7e0" }}>
        <KeyedText text={text} />
      </span>
    </div>
  );
}

type Props = {
  text: string;
  tone: HighlightTone;
  // `data-hud` de cada convite (os testes e os E2E acham o balão por ele).
  hud: string;
  // Célula do mapa do alvo: o rabo aponta para ela, com o balão logo acima. Sem ela, o balão fica no lugar.
  at?: Position;
};

export function HelpBalloon({ text, tone, hud, at }: Props) {
  const anchor: CSSProperties | undefined = at && { position: "absolute", left: cells(at.x + 0.5), top: cells(at.y - LIFT), zIndex: 5 };
  return (
    <div role="status" data-hud={hud} data-tone={tone} data-at={at ? `${at.x},${at.y}` : undefined} className="pointer-events-none" style={anchor}>
      <div className={at ? "absolute bottom-0 left-0 w-max -translate-x-1/2" : "inline-block"}>
        <div className="help-pop flex flex-col items-center" style={outline(tone)}>
          <Parchment text={text} />
          <ItemIcon sheet={SHEETS.hudBalao} frame="balao-rabo" className="shrink-0" style={{ width: 10 * PX, height: 7 * PX, marginTop: -PX }} />
        </div>
      </div>
    </div>
  );
}
