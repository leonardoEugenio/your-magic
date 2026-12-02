"use client";

import type { CSSProperties } from "react";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { buildingSheet, SHEETS, towerSheet, type Sheet } from "@/app/lib/sprites";
import type { Team } from "@/app/types/room";
import { MENU_BUILD_TYPES, STRUCTURES, type BuildableType } from "@/app/types/structure";

// be44 (AC-441): roda de construção em pixel art (folhas hud/roda e hud/construcao). As peças ficam em
// círculo no anel do disco, cada uma com o número, o nome e o preço; no meio, o X com o chip "C" sai do
// modo construção. Clicar fora fecha a roda sem escolher.

const DISK = 360;
// Raio do círculo das peças (no meio do anel do disco) e tamanho de cada casa.
const RADIUS = 122;
const SLOT = 70;

type Stock = { points: number; industrial: number };
type Props = {
  team: Team;
  // A peça atual (a casa dela fica dourada).
  item: BuildableType;
  warehouse?: Stock;
  onPick: (type: BuildableType) => void;
  // X do centro: fecha a roda e sai do modo construção.
  onLeave: () => void;
  // Clique fora da roda: só fecha a roda.
  onDismiss: () => void;
};

export type MenuPiece = (typeof MENU_BUILD_TYPES)[number];

// O desenho de cada peça, da folha do time (AC-450: a torreta tem o desenho inteiro, feito para a roda).
const PIECE_ART: Record<MenuPiece, (team: Team) => { sheet: Sheet; frame: string; tall?: boolean }> = {
  muro: (team) => ({ sheet: buildingSheet(team), frame: "muro" }),
  portao: (team) => ({ sheet: buildingSheet(team), frame: "portao" }),
  torre: (team) => ({ sheet: towerSheet(team), frame: "torre", tall: true }),
  torreta: (team) => ({ sheet: SHEETS.hudConstrucao, frame: `torreta-${team}` }),
};

// O desenho da peça na roda e no card. `size`: o lado da caixa em px (a torre, alta, fica com metade da largura).
export function PieceIcon({ type, team, size }: { type: MenuPiece; team: Team; size: number }) {
  const art = PIECE_ART[type](team);
  return <ItemIcon sheet={art.sheet} frame={art.frame} style={{ width: art.tall ? size / 2 : size, height: size }} />;
}

// Texto de ajuda da roda e da etiqueta do modo ligado (ASM-306: os botões do mouse de hoje).
export function buildHelpText(item: BuildableType): string {
  return `Esquerdo: construir · Direito: remover · C: sair ou trocar${item === "torre" ? " · R: girar a torre" : ""}`;
}

// Onde fica a peça `index` no círculo (a primeira em cima, seguindo o relógio).
function slotPlace(index: number): CSSProperties {
  const angle = (index / MENU_BUILD_TYPES.length) * 2 * Math.PI - Math.PI / 2;
  return { left: DISK / 2 + RADIUS * Math.cos(angle) - SLOT / 2, top: DISK / 2 + RADIUS * Math.sin(angle) - SLOT / 2, width: SLOT, height: SLOT };
}

// Preço da peça: materiais (e industrial, se tiver), em vermelho se o armazém não paga.
function PiecePrice({ cost, industrialCost, warehouse }: { cost: number; industrialCost: number; warehouse?: Stock }) {
  const pays = (have: number | undefined, need: number) => (warehouse && (have ?? 0) >= need ? "text-cave-gold" : "text-red-400");
  return (
    <span className="flex items-center gap-1">
      <span className={`flex items-center gap-0.5 ${pays(warehouse?.points, cost)}`}>
        <ItemIcon frame="material" className="size-3.5" />
        {cost}
      </span>
      {industrialCost > 0 && (
        <span className={`flex items-center gap-0.5 ${pays(warehouse?.industrial, industrialCost)}`}>
          <ItemIcon frame="industrial" className="size-3.5" />
          {industrialCost}
        </span>
      )}
    </span>
  );
}

// Uma peça da roda: a casa (dourada na peça atual), o desenho, o número e, embaixo, o nome e o preço
// (vermelho se o armazém não paga).
function WheelPiece({ type, index, team, current, warehouse, onPick }: { type: MenuPiece; index: number; team: Team; current: boolean; warehouse?: Stock; onPick: Props["onPick"] }) {
  const { name, cost, industrialCost = 0 } = STRUCTURES[type];
  return (
    <button type="button" aria-label={`${index + 1}. ${name}`} aria-pressed={current} onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(type)} className="absolute hover:brightness-125 active:translate-y-0.5" style={slotPlace(index)}>
      <ItemIcon sheet={SHEETS.hudConstrucao} frame={current ? "slot-ativo" : "slot"} className="absolute inset-0 h-full w-full" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <PieceIcon type={type} team={team} size={44} />
      </span>
      <span className="absolute left-1.5 top-0.5 text-sm font-black text-white [text-shadow:0_2px_0_#0e0914]">{index + 1}</span>
      <span className="absolute left-1/2 top-full mt-0.5 flex -translate-x-1/2 flex-col items-center whitespace-nowrap bg-[#1c1326]/90 px-1.5 text-xs font-bold leading-tight text-violet-100">
        {name}
        <PiecePrice cost={cost} industrialCost={industrialCost} warehouse={warehouse} />
      </span>
    </button>
  );
}

// O X do centro com o chip "C".
function CenterButton({ onLeave }: { onLeave: () => void }) {
  return (
    <button type="button" aria-label="Sair do modo construção" title="Sair do modo construção (C)" onClick={onLeave} className="absolute left-1/2 top-1/2 size-[72px] -translate-x-1/2 -translate-y-1/2 hover:brightness-125 active:translate-y-[calc(-50%+2px)]">
      <ItemIcon sheet={SHEETS.hudConstrucao} frame="centro" className="absolute inset-0 h-full w-full" />
      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-2 border-[#0e0914] bg-cave-gold px-1.5 text-xs font-black text-[#3b2410]">C</span>
    </button>
  );
}

// O estoque do armazém (que paga as peças) ou o aviso de que sem ele não dá para construir.
function WheelStock({ warehouse }: { warehouse?: Stock }) {
  if (!warehouse) return <p className="text-red-300">Sem armazém não dá para construir: compre um na loja da sua casa (F perto dela)</p>;
  return (
    <p className="flex items-center gap-2 text-cyan-200">
      Armazém: <ItemIcon frame="material" className="size-4" />
      {warehouse.points} <ItemIcon frame="industrial" className="size-4" />
      {warehouse.industrial}
    </p>
  );
}

export function BuildWheel({ team, item, warehouse, onPick, onLeave, onDismiss }: Props) {
  return (
    <div data-build-wheel className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-cave-void/40" onMouseDown={(event) => event.preventDefault()} onClick={(event) => event.target === event.currentTarget && onDismiss()}>
      <div role="menu" aria-label="Roda de construção" className="relative shrink-0" style={{ width: DISK, height: DISK }}>
        <ItemIcon sheet={SHEETS.hudRoda} frame="roda" className="absolute inset-0 h-full w-full" />
        {MENU_BUILD_TYPES.map((type, index) => (
          <WheelPiece key={type} type={type} index={index} team={team} current={item === type} warehouse={warehouse} onPick={onPick} />
        ))}
        <CenterButton onLeave={onLeave} />
      </div>
      <div className="pointer-events-none flex flex-col items-center gap-1 border-4 border-[#1c1326] bg-[#1c1326]/90 px-4 py-2 text-sm text-violet-100">
        <p className="text-base font-bold text-cave-gold">{buildHelpText(item)}</p>
        <WheelStock warehouse={warehouse} />
      </div>
    </div>
  );
}
