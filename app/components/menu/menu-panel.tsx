"use client";

import type { CSSProperties, ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { useTilePattern } from "@/app/hooks/use-tile-pattern";
import { SHEETS, type Sheet } from "@/app/lib/sprites";

// Cartão das telas de sala no estilo do jogo: moldura de pedra da caverna com rebites dourados
// nos cantos, miolo escuro e uma faixa de título com o ícone em pixel art numa plaquinha,
// para entender o cartão só de olhar. `order`: a vez do cartão na entrada (um depois do outro).
// `iconSheet`: o ícone vem de outra folha (o manual usa a estante da casa, que é mais alta que larga).
export function MenuPanel({ icon, iconSheet, title, children, className = "", order = 0 }: { icon: string; iconSheet?: Sheet; title: string; children: ReactNode; className?: string; order?: number }) {
  const wall = useTilePattern(SHEETS.tiles, [["parede-frente"]]);
  return (
    <section
      aria-label={title}
      className={`menu-card relative flex flex-col p-2 shadow-[0_0_0_3px_#0e0914,0_10px_0_rgba(0,0,0,0.35),0_0_28px_rgba(168,85,247,0.35)] ${className}`}
      style={{ backgroundColor: "#4a3563", animationDelay: `${order * 90}ms`, ...(wall && { backgroundImage: `url(${wall})`, backgroundSize: "48px", imageRendering: "pixelated" }) }}
    >
      {["left-0.5 top-0.5", "right-0.5 top-0.5", "bottom-0.5 left-0.5", "bottom-0.5 right-0.5"].map((corner) => (
        <span key={corner} aria-hidden="true" className={`menu-rivet absolute h-2 w-2 ${corner}`} />
      ))}
      <div className="flex flex-1 flex-col gap-3 bg-[#140d1c]/95 p-4 shadow-[inset_0_0_0_3px_#0e0914]">
        <PanelTitle icon={icon} iconSheet={iconSheet} title={title} />
        {children}
      </div>
    </section>
  );
}

// Faixa de título do cartão: o ícone numa plaquinha dourada e o nome.
function PanelTitle({ icon, iconSheet, title }: { icon: string; iconSheet?: Sheet; title: string }) {
  return (
    <h2 className="-mx-4 -mt-4 flex items-center gap-3 border-b-4 border-[#0e0914] bg-[#241833] px-3 py-2 text-lg font-black uppercase tracking-widest text-white">
      <span className="grid h-10 w-10 shrink-0 place-items-center border-2 border-[#fbbf24]/70 bg-[#0b0710]">
        <ItemIcon frame={icon} sheet={iconSheet} className={iconSheet ? "h-8 w-[1.333rem]" : "h-8 w-8"} />
      </span>
      {title}
    </h2>
  );
}

// Tamanho na tela de uma palavra do logo: `--logo-px` é quanto vale um pixel da arte.
function logoSize(word: "your" | "magic"): CSSProperties {
  const frame = SHEETS.hudLogo.frames[word];
  return { width: `calc(var(--logo-px) * ${frame.w})`, height: `calc(var(--logo-px) * ${frame.h})` };
}

// Título do jogo: o logo em pixel art (folha hud/logo), flutuando de leve, com a frase do jogo
// embaixo. As duas palavras ficam lado a lado e quebram em duas linhas em tela estreita.
export function GameTitle() {
  return (
    <header className="flex flex-col items-center gap-2">
      <h1 aria-label="Your Magic" className="game-logo flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
        <span className="sr-only">
          Your <span>Magic</span>
        </span>
        <ItemIcon frame="your" sheet={SHEETS.hudLogo} style={logoSize("your")} />
        <ItemIcon frame="magic" sheet={SHEETS.hudLogo} style={logoSize("magic")} />
      </h1>
      <p className="text-center text-xs font-bold uppercase tracking-[0.3em] text-violet-200/80 sm:text-sm">Crie a sua magia · Capture a bandeira</p>
    </header>
  );
}
