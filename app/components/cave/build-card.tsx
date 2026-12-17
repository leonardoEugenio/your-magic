"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";
import { buildHelpText, PieceIcon, type MenuPiece } from "@/app/components/cave/build-wheel";
import { TURRETS } from "@/app/game/turret-catalog";
import { AMMO_LABEL } from "@/app/types/resources";
import type { Team } from "@/app/types/room";
import { STRUCTURES } from "@/app/types/structure";

// be44 (AC-451): com o modo construção ligado e a roda fechada, um card com a peça escolhida: o desenho, o
// nome, o preço, o que ela faz e a ajuda dos botões. Na torreta, também a bala que ela usa.

type Stock = { points: number; industrial: number };

// O que cada peça faz, com os números dos catálogos (vida em STRUCTURES, a torreta em TURRETS).
export function pieceDescription(type: MenuPiece): string {
  const { health } = STRUCTURES[type];
  if (type === "muro") return `Bloqueia a passagem e a visão de todo mundo. Vida ${health}.`;
  if (type === "portao") return `Seu time atravessa, o inimigo não. Tapa a visão. Vida ${health}.`;
  if (type === "torre") return `Fica no lugar de um muro e ocupa 2 blocos: entre por baixo para subir e ver de cima. Vida ${health}.`;
  const { range, burst, damage } = TURRETS.torreta;
  return `Atira sozinha no inimigo mais perto, até ${range} blocos: rajadas de ${burst} tiros de ${damage} de dano. Vida ${health}.`;
}

// A bala da torreta: munição média, que sai do armazém do time quando se recarrega com F.
function TurretAmmo() {
  return (
    <p data-turret-ammo className="flex items-center gap-1.5 text-sm font-bold text-amber-200">
      <ItemIcon frame="municao-media" className="size-5" />
      Usa {AMMO_LABEL.media.toLowerCase()} do armazém · F perto dela recarrega {TURRETS.torreta.reload.amount}
    </p>
  );
}

// Preço da peça, pago pelo armazém (vermelho se ele não paga).
function CardPrice({ type, warehouse }: { type: MenuPiece; warehouse?: Stock }) {
  const { cost, industrialCost = 0 } = STRUCTURES[type];
  const tone = (have: number | undefined, need: number) => (warehouse && (have ?? 0) >= need ? "text-cave-gold" : "text-red-400");
  return (
    <span className="flex items-center gap-2 text-sm font-bold">
      <span className={`flex items-center gap-0.5 ${tone(warehouse?.points, cost)}`}>
        <ItemIcon frame="material" className="size-4" />
        {cost}
      </span>
      {industrialCost > 0 && (
        <span className={`flex items-center gap-0.5 ${tone(warehouse?.industrial, industrialCost)}`}>
          <ItemIcon frame="industrial" className="size-4" />
          {industrialCost}
        </span>
      )}
    </span>
  );
}

// O estoque do armazém, que paga as peças (ou o aviso de que sem ele não se constrói).
function CardStock({ warehouse }: { warehouse?: Stock }) {
  if (!warehouse) return <p className="text-red-300">Sem armazém não dá para construir: conserte o da sua casa (F perto dele)</p>;
  return (
    <p className="flex items-center gap-1 text-cyan-200">
      Armazém: <ItemIcon frame="material" className="size-4" />
      {warehouse.points} <ItemIcon frame="industrial" className="size-4" />
      {warehouse.industrial}
    </p>
  );
}

export function BuildCard({ type, team, warehouse }: { type: MenuPiece; team: Team; warehouse?: Stock }) {
  return (
    <section
      data-build-bar
      data-build-card={type}
      aria-label={`Construindo: ${STRUCTURES[type].name}`}
      className="pointer-events-none absolute bottom-2 left-1/2 z-20 flex w-[min(30rem,calc(100vw-1rem))] -translate-x-1/2 gap-3 border-4 border-[#1c1326] bg-[#2a1f36]/95 p-3 text-xs text-violet-100 shadow-[0_0_0_2px_#fbbf24,0_0_18px_rgba(251,191,36,0.35)]"
    >
      <span className="grid size-16 shrink-0 place-items-center border-4 border-[#0e0914] bg-[#1c1326]">
        <PieceIcon type={type} team={team} size={48} />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <header className="flex items-center justify-between gap-2">
          <h3 className="text-base font-black uppercase tracking-wider text-cave-gold [text-shadow:0_2px_0_#0e0914]">{STRUCTURES[type].name}</h3>
          <CardPrice type={type} warehouse={warehouse} />
        </header>
        <p className="text-sm text-violet-100">{pieceDescription(type)}</p>
        {type === "torreta" && <TurretAmmo />}
        <CardStock warehouse={warehouse} />
        <p className="text-violet-300">{buildHelpText(type)}</p>
      </div>
    </section>
  );
}
