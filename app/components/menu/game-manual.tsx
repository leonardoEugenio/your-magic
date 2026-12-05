"use client";

import { useState, type ReactNode } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { MenuPanel } from "@/app/components/menu/menu-panel";
import { SHEETS, type Sheet } from "@/app/lib/sprites";
import { REWARD } from "@/app/game/miner";
import { TEAM_LIMITS } from "@/app/types/structure";

// Manual do jogo (a estante da casa): um livro curto, uma página por vez, com "anterior" e "próxima".
// Os prints ficam em public/manual em WebP pequeno e só baixam quando o manual abre (nada pesa na tela inicial).

type Art = { frame: string; sheet: Sheet };
type Page = { tab: string; title: string; text: ReactNode[]; shots?: string[]; art?: Art[] };

const KEYS: [string, string][] = [
  ["W A S D", "andar"],
  ["Espaço", "bater, minerar e atirar"],
  ["F", "loja, pegar bandeira, encaixar bateria"],
  ["1 a 9", "trocar de item"],
  ["R", "recarregar"],
  ["C", "construir"],
  ["Tab", "mochila"],
  ["M", "mapa"],
  ["G", "soltar a bandeira"],
  ["Esc", "menu"],
];

const PAGES: Page[] = [
  {
    tab: "Objetivo",
    title: "Capture a bandeira",
    shots: ["objetivo"],
    text: [
      "São dois times, vermelho e azul, cada um com uma casa e uma bandeira dentro dela.",
      "Pegue a bandeira do inimigo e leve até a sua casa. Ganha quem fizer os pontos da sala primeiro.",
    ],
  },
  {
    tab: "Minerar",
    title: "Junte materiais",
    shots: ["minerar"],
    text: [
      "Todo mundo começa sem nada. Bata nas paredes de pedra (Espaço) e cada bloco vira 1 material.",
      "O minério azul só quebra com a picareta e dá material industrial, que compra as coisas mais fortes.",
    ],
  },
  {
    tab: "Loja",
    title: "Compre na loja da casa",
    shots: ["loja-f", "loja"],
    text: [
      "Dentro da sua casa, chegue perto da loja e aperte F.",
      "Comece pela picareta. Depois vêm espada, machado, arco, pistola e, por último, shotgun e sniper.",
    ],
  },
  {
    tab: "Base",
    title: "Monte a sua base",
    art: [
      { frame: "armazem", sheet: SHEETS.vermelho },
      { frame: "muro", sheet: SHEETS.vermelho },
      { frame: "portao", sheet: SHEETS.vermelho },
      { frame: "torreta", sheet: SHEETS.torretaVermelho },
    ],
    text: [
      "Compre o armazém na loja e coloque perto da casa: ele guarda os materiais do time.",
      "Aperte C para escolher muro, portão, torre ou torreta e clique onde quer pôr.",
      `Cada time pode ter até ${TEAM_LIMITS[0].max} muros e portões e ${TEAM_LIMITS[1].max} torretas.`,
    ],
  },
  {
    tab: "Mineradora",
    title: "Ligue a mineradora",
    art: [
      { frame: "bateria", sheet: SHEETS.itens },
      { frame: "off", sheet: SHEETS.mineradora },
    ],
    text: [
      "A mineradora fica no meio do mapa. Compre a bateria na loja, leve até ela e aperte F no encaixe.",
      `Fique 30 segundos no círculo azul. Quem estiver no controle no fim ganha ${REWARD.industrial} de industrial e ${REWARD.points} materiais.`,
      "O outro time recebe um alerta e vai tentar te tirar de lá.",
    ],
  },
  {
    tab: "Bandeira",
    title: "Leve a bandeira para casa",
    art: [
      { frame: "bandeira-1", sheet: SHEETS.azul },
      { frame: "porta", sheet: SHEETS.vermelho },
      { frame: "bandeira-1", sheet: SHEETS.vermelho },
    ],
    text: [
      "Ache a casa inimiga, entre pela porta e aperte F perto da bandeira.",
      "Com ela na mão você não usa armas. Leve até dentro da sua casa para fazer o ponto.",
      "Se você morrer, a bandeira cai. Depois de 10 segundos no chão, ela volta para a casa do dono.",
    ],
  },
  { tab: "Teclas", title: "Teclas", text: [] },
];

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
        {page.shots?.map((name) => (
          // eslint-disable-next-line @next/next/no-img-element -- print pequeno em WebP, baixado só com o manual aberto
          <img key={name} src={`/manual/${name}.webp`} alt="" loading="lazy" className="w-full border-2 border-[#3b2a4f]" style={{ imageRendering: "pixelated" }} />
        ))}
        {page.art && (
          <div className="flex items-end justify-center gap-4 border-2 border-[#3b2a4f] bg-[#0b0710] p-3">
            {page.art.map((art, i) => (
              <ItemIcon key={i} frame={art.frame} sheet={art.sheet} style={{ width: art.sheet.frames[art.frame].w * 3, height: art.sheet.frames[art.frame].h * 3 }} />
            ))}
          </div>
        )}
        {page.text.map((line) => (
          <p key={line as string} className="text-sm leading-relaxed text-violet-100">{line}</p>
        ))}
        {page.tab === "Teclas" && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
            {KEYS.map(([key, what]) => (
              <div key={key} className="contents">
                <dt className="justify-self-start border-2 border-[#fbbf24]/70 bg-[#0b0710] px-1.5 text-xs font-black text-[#fde68a]">{key}</dt>
                <dd className="text-violet-100">{what}</dd>
              </div>
            ))}
          </dl>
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
