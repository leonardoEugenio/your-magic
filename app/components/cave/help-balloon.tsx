import type { CSSProperties, ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { HIGHLIGHT, KeyedText, type HighlightTone } from "@/app/components/cave/highlight";
import { SHEETS } from "@/app/lib/sprites";
import type { Position } from "@/app/types/cave";

// be44 (AC-439, AC-449): balão de pergaminho em pixel art (folha hud/balao) com o convite da tecla,
// preso ao mapa em cima do que se vai usar. Um pixel da arte vale 3 px de tela (2 px no balão pequeno).
const cells = (n: number) => `calc(var(--cell) * ${n})`;
// O rabo para um pouco acima do alvo: o nome de quem está colado nele (em cima da cabeça) continua à mostra.
const LIFT = 0.6;

export type BalloonSize = "normal" | "small";
const SIZES: Record<BalloonSize, { px: number; text: string; detail: string }> = {
  normal: { px: 3, text: "text-lg sm:text-xl", detail: "text-xs sm:text-sm" },
  small: { px: 2, text: "text-sm sm:text-base", detail: "text-[10px] sm:text-xs" },
};

// Contorno grosso na cor do tipo seguindo o desenho (balão e rabo) e o brilho em volta.
function outline(tone: HighlightTone, px: number): CSSProperties {
  const { frame, glow } = HIGHLIGHT[tone];
  const edge = [`${px}px 0`, `-${px}px 0`, `0 ${px}px`, `0 -${px}px`].map((offset) => `drop-shadow(${offset} 0 ${frame})`).join(" ");
  return { filter: `${edge} drop-shadow(0 0 10px ${glow})`, "--help-glow": glow } as CSSProperties;
}

// O pergaminho (20 px de altura na arte) fatiado em 9: as pontas de 6 px e as 3 fileiras de cima e de baixo
// ficam do tamanho da arte; o meio estica (ele é igual em toda a largura e altura). Assim o balão cresce
// com o texto, em uma ou mais linhas, sem deformar os cantos.
const EDGE_W = 6;
const EDGE_H = 3;
const ART_H = 20;
const COLUMNS = [
  { frame: "balao-esq", x: 0, w: EDGE_W },
  { frame: "balao-meio", x: 0, w: 16 },
  { frame: "balao-dir", x: 0, w: EDGE_W },
];
const ROWS = [
  { y: 0, h: EDGE_H },
  { y: EDGE_H, h: ART_H - 2 * EDGE_H },
  { y: ART_H - EDGE_H, h: EDGE_H },
];

function ParchmentBack({ px }: { px: number }) {
  return (
    <span aria-hidden="true" className="absolute inset-0 grid" style={{ gridTemplateColumns: `${EDGE_W * px}px 1fr ${EDGE_W * px}px`, gridTemplateRows: `${EDGE_H * px}px 1fr ${EDGE_H * px}px` }}>
      {ROWS.flatMap((row) => COLUMNS.map((column) => <ItemIcon key={`${column.frame}-${row.y}`} sheet={SHEETS.hudBalao} frame={column.frame} crop={{ x: column.x, y: row.y, w: column.w, h: row.h }} className="h-full w-full" />))}
    </span>
  );
}

const detailLines = (detail: ReactNode): ReactNode[] => {
  if (typeof detail === "string") return detail.split("\n");
  return detail ? [detail] : [];
};

// O pergaminho com o texto (cada "\n" é uma linha, centrada) e a tecla dourada. `detail` (be51): o que vai
// embaixo, em letra menor: linhas de explicação ou um conteúdo pronto, como o preço com ícones (be61).
function Parchment({ text, detail, size }: { text: string; detail?: ReactNode; size: BalloonSize }) {
  const { px, text: textSize, detail: detailSize } = SIZES[size];
  return (
    <div className="relative flex items-center justify-center" style={{ minHeight: ART_H * px, padding: `${4 * px}px ${7 * px}px` }}>
      <ParchmentBack px={px} />
      <span className={`relative flex flex-col items-center whitespace-nowrap text-center font-black leading-tight text-[#3b2410] ${textSize}`} style={{ textShadow: "0 1px 0 #fff7e0" }}>
        {text.split("\n").map((line) => (
          <span key={line} data-line>
            <KeyedText text={line} />
          </span>
        ))}
        {detailLines(detail).map((line, index) => (
          <span key={index} data-line data-detail className={`font-bold ${detailSize}`}>
            {line}
          </span>
        ))}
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
  size?: BalloonSize;
  // be51: explicação embaixo do convite, em letra menor.
  detail?: ReactNode;
};

export function HelpBalloon({ text, detail, tone, hud, at, size = "normal" }: Props) {
  const { px } = SIZES[size];
  const anchor: CSSProperties | undefined = at && { position: "absolute", left: cells(at.x + 0.5), top: cells(at.y - LIFT), zIndex: 5 };
  return (
    <div role="status" data-hud={hud} data-tone={tone} data-size={size} data-at={at ? `${at.x},${at.y}` : undefined} className="pointer-events-none" style={anchor}>
      <div className={at ? "absolute bottom-0 left-0 w-max -translate-x-1/2" : "inline-block"}>
        <div className="help-pop flex flex-col items-center" style={outline(tone, px)}>
          <Parchment text={text} detail={detail} size={size} />
          <ItemIcon sheet={SHEETS.hudBalao} frame="balao-rabo" className="shrink-0" style={{ width: 10 * px, height: 7 * px, marginTop: -px }} />
        </div>
      </div>
    </div>
  );
}
