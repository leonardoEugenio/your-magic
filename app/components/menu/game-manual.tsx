"use client";

import { useState } from "react";
import { MenuPanel } from "@/app/components/menu/menu-panel";
import { TutorialPlayer } from "@/app/components/menu/tutorial-player";
import { SHEETS } from "@/app/lib/sprites";
import { TUTORIAL_PAGES } from "@/app/lib/tutorial/pages";
import type { Scene } from "@/app/lib/tutorial/script";

// Manual do jogo (a estante da casa): uma regra por página, encenada com balões (app/lib/tutorial), com
// "anterior" e "próxima". As folhas de arte só baixam quando a página que as usa abre.

const KEYS: [string, string][] = [
  ["W A S D", "andar"],
  ["Espaço", "bater, minerar e atirar"],
  ["Clique direito", "dash, giro ou mira (conforme a arma)"],
  ["F", "loja, bandeira, bateria, saque, curar, consertar, detonar C4"],
  ["1 a 9", "trocar de item"],
  ["R", "recarregar"],
  ["C", "construir"],
  ["Tab", "mochila"],
  ["M", "mapa"],
  ["Enter", "chat (Tab troca entre todos e equipe)"],
  ["G", "soltar a bandeira"],
  ["Esc", "menu"],
];

type Page = { tab: string; title: string; scene?: Scene; shot?: string };

// A página da loja mostra também a foto da loja aberta.
const PAGES: Page[] = [
  ...TUTORIAL_PAGES.map((page) => (page.tab === "Loja" ? { ...page, shot: "loja" } : page)),
  { tab: "Teclas", title: "Teclas" },
];

function KeyList() {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
      {KEYS.map(([key, what]) => (
        <div key={key} className="contents">
          <dt className="justify-self-start border-2 border-[#fbbf24]/70 bg-[#0b0710] px-1.5 text-xs font-black text-[#fde68a]">{key}</dt>
          <dd className="text-violet-100">{what}</dd>
        </div>
      ))}
    </dl>
  );
}

export function GameManual() {
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const last = PAGES.length - 1;
  return (
    <MenuPanel icon="estante" iconSheet={SHEETS.cenariosMenu} title="Manual do jogo">
      <nav aria-label="Páginas do manual" className="flex flex-wrap gap-1">
        {PAGES.map((item, i) => (
          <button
            key={item.tab}
            type="button"
            aria-current={i === index ? "page" : undefined}
            onClick={() => setIndex(i)}
            className={`border-2 px-2 py-1 text-[11px] font-black uppercase tracking-wider ${i === index ? "border-[#fbbf24] bg-[#3b2a1a] text-[#fde68a]" : "border-[#3b2a4f] bg-[#0b0710] text-violet-300 hover:border-[#6b4f8a]"}`}
          >
            {i + 1}. {item.tab}
          </button>
        ))}
      </nav>
      <article className="flex min-h-[18rem] flex-col gap-3">
        <h3 className="text-lg font-black text-white">{page.title}</h3>
        {page.scene ? <TutorialPlayer key={page.tab} scene={page.scene} /> : <KeyList />}
        {page.shot && (
          // eslint-disable-next-line @next/next/no-img-element -- print pequeno em WebP, baixado só com o manual aberto
          <img src={`/manual/${page.shot}.webp`} alt="A loja aberta" loading="lazy" className="w-full border-2 border-[#3b2a4f]" style={{ imageRendering: "pixelated" }} />
        )}
      </article>
      <div className="flex items-center justify-between gap-2">
        <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="menu-button bg-[#3b2a4f] px-3 py-2 text-sm font-black uppercase text-violet-100 disabled:opacity-40">
          ‹ Anterior
        </button>
        <span className="text-xs font-bold text-violet-300">{index + 1} / {PAGES.length}</span>
        <button type="button" disabled={index === last} onClick={() => setIndex(index + 1)} className="menu-button bg-[#7c3aed] px-3 py-2 text-sm font-black uppercase text-white disabled:opacity-40">
          Próxima ›
        </button>
      </div>
    </MenuPanel>
  );
}
