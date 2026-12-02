import type { CSSProperties, ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { SHEETS } from "@/app/lib/sprites";

// be44 (AC-449): o destaque dos textos de ajuda e de evento, no estilo do aviso da bandeira (game-alert):
// dourado é o que dá para fazer, vermelho é o que falta ou é perigo. Letra grande, em negrito e com
// sombra; moldura grossa com brilho; entra quicando e pulsa de leve (`help-pop`, em globals.css).
export type HighlightTone = "action" | "danger";

export const HIGHLIGHT: Record<HighlightTone, { frame: string; glow: string; text: string }> = {
  action: { frame: "#fbbf24", glow: "rgba(251, 191, 36, 0.7)", text: "#fde68a" },
  danger: { frame: "#ef4444", glow: "rgba(239, 68, 68, 0.75)", text: "#fecaca" },
};

// Sombra dura embaixo das letras (a mesma do título do aviso grande).
export const TEXT_SHADOW = "0 2px 0 #0e0914";

// Teclas que viram a tecla dourada dentro do texto.
const KEYS = /\b(F|G|R|Tab)\b/;

// A tecla dourada de pixel art (quadro `tecla` da folha hud/balao) com a letra por cima.
export function KeyCap({ label }: { label: string }) {
  return (
    <span data-key={label} className="relative mx-0.5 inline-flex h-7 min-w-7 items-center justify-center px-1.5 align-middle text-base font-black text-[#3b2410]" style={{ textShadow: "0 1px 0 #fff7e0" }}>
      <ItemIcon sheet={SHEETS.hudBalao} frame="tecla" className="absolute inset-0 h-full w-full" />
      <span className="relative">{label}</span>
    </span>
  );
}

// O texto com cada F, R ou Tab trocado pela tecla dourada (o texto lido continua o mesmo).
export function KeyedText({ text }: { text: string }) {
  return (
    <>
      {text.split(KEYS).map((part, index) => (index % 2 === 1 ? <KeyCap key={index} label={part} /> : part))}
    </>
  );
}

// Moldura grossa na cor do tipo, com brilho, para os textos que não ficam num balão.
export function highlightFrame(tone: HighlightTone): CSSProperties {
  const { frame, glow } = HIGHLIGHT[tone];
  return { borderColor: frame, "--help-glow": glow, boxShadow: `0 0 0 3px #0e0914, 0 0 18px ${glow}` } as CSSProperties;
}

// Caixa de destaque: fundo de pedra escura, moldura grossa e letra grande na cor do tipo.
export function HighlightBox({ tone, children, className = "", ...rest }: { tone: HighlightTone; children: ReactNode; className?: string; role?: string } & Record<`data-${string}`, string>) {
  return (
    <span
      {...rest}
      data-tone={tone}
      className={`help-pop inline-block border-4 bg-[#1c1326]/95 px-3 py-1 text-center text-lg font-black leading-8 ${className}`}
      style={{ ...highlightFrame(tone), color: HIGHLIGHT[tone].text, textShadow: TEXT_SHADOW }}
    >
      {children}
    </span>
  );
}
