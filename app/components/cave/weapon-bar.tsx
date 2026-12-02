"use client";

import { memo, useCallback, useState } from "react";
import { WeaponIcon } from "@/app/components/cave/item-icon";
import { HudShortcut } from "@/app/components/cave/hud-shortcut";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView, WeaponType } from "@/app/types/weapon";

type WeaponBarProps = {
  view: PlayerView;
  // Abre o inventário (a mochila ao lado da barra).
  onOpenBackpack?: () => void;
};

export const WEAPON_TYPE_LABEL: Record<WeaponType, string> = {
  corpo_a_corpo: "corpo a corpo",
  projetil: "projétil",
  explosiva: "explosiva",
  raio: "raio",
  area: "área",
};

// Barra de progresso da arma em construção: materiais já postos / preço.
function SlotProgress({ slot }: { slot: SlotView }) {
  const percent = Math.round((slot.progress / slot.price) * 100);
  return (
    <span
      role="progressbar"
      aria-label={`Construindo ${slot.name}`}
      aria-valuemin={0}
      aria-valuemax={slot.price}
      aria-valuenow={slot.progress}
      className="relative block h-3 w-full overflow-hidden bg-[#2a1f36] text-[9px] leading-3"
    >
      <span className="absolute inset-y-0 left-0 bg-[#a855f7]" style={{ width: `${percent}%` }} />
      <span className="relative block text-center font-semibold text-white">
        {slot.progress}/{slot.price}
      </span>
    </span>
  );
}

function SlotDetails({ slot, id }: { slot: SlotView; id: string }) {
  return (
    <span
      id={id}
      role="tooltip"
      className="absolute bottom-full left-1/2 z-20 mb-1 w-48 -translate-x-1/2 border-2 border-[#6b4f8a] bg-[#1a1025] p-2 text-left text-xs text-white shadow"
    >
      <strong className="block">{slot.name}</strong>
      {slot.description && <span className="block">{slot.description}</span>}
      <span className="block">Tipo: {WEAPON_TYPE_LABEL[slot.weaponType]}</span>
      <span className="block">Preço: {slot.price} materiais</span>
    </span>
  );
}

// Ícone de "+" do espaço vazio, em pixel art (cada quadrado é um pixel do viewBox 7 × 7).
function EmptySlotIcon() {
  return (
    <svg data-icon="plus" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true" className="h-5 w-5">
      <rect x={3} y={1} width={1} height={5} fill="#6b4f8a" />
      <rect x={1} y={3} width={5} height={1} fill="#6b4f8a" />
    </svg>
  );
}

// Ícone da arma no espaço: o mesmo desenho que o boneco segura. O soco não tem
// desenho de arma: mostra o punho.
export function SlotIcon({ slot, weapon }: { slot: SlotView | null; weapon: string }) {
  if (weapon === "soco") return <FistIcon />;
  return <WeaponIcon name={weapon} type={slot?.weaponType ?? "corpo_a_corpo"} className="h-7 w-7" />;
}

function FistIcon() {
  return (
    <svg data-icon="fist" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true" className="h-6 w-6">
      <rect x={1} y={2} width={6} height={5} fill="#2a1820" />
      <rect x={2} y={3} width={4} height={3} fill="#f2ac7c" />
      <rect x={2} y={3} width={4} height={1} fill="#ffdcb4" />
    </svg>
  );
}

type SlotCellProps = {
  index: number;
  weapon: string | null;
  slot: SlotView | null;
  selected: boolean;
  open: boolean;
  onOpen: (index: number, open: boolean) => void;
};

// memo: a casa só é refeita quando o que ela mostra muda (a tela do servidor chega ~30 vezes por segundo).
const SlotCell = memo(function SlotCell({ index, weapon, slot, selected, open, onOpen }: SlotCellProps) {
  const detailsId = `slot-details-${index + 1}`;
  // Mouse por cima ou foco do teclado abrem os detalhes.
  const show = () => slot && onOpen(index, true);
  const hide = () => onOpen(index, false);
  // Paleta da caverna: dourado no selecionado, pedra roxa nos demais.
  const tone = selected
    ? "border-[#fbbf24] bg-[#3b2a4f] text-[#fbbf24] shadow-[0_0_0_2px_#1a1025,0_0_8px_#fbbf24]"
    : "border-[#6b4f8a] bg-[#1c1326] text-[#c4b5fd]";
  // Atributos que os testes E2E usam para achar o espaço e o estado dele.
  const data = {
    "data-slot": index + 1,
    "data-selected": selected,
    "data-weapon": weapon ?? "",
    "data-status": slot?.status ?? "",
  };
  return (
    <li
      {...data}
      tabIndex={slot ? 0 : undefined}
      aria-describedby={slot && open ? detailsId : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      className={`relative flex h-14 w-[min(3.5rem,calc((100vw-11rem)/9))] shrink-0 flex-col items-center justify-between border-4 p-0.5 text-[10px] sm:h-16 sm:w-14 sm:p-1 sm:text-xs ${tone}`}
    >
      <span className="self-start font-bold">{index + 1}</span>
      {weapon ? <SlotIcon slot={slot} weapon={weapon} /> : <EmptySlotIcon />}
      {weapon && <span className="w-full truncate text-center">{weapon}</span>}
      {slot?.status === "construindo" && <SlotProgress slot={slot} />}
      {slot?.status === "pronta" && slot.ammo !== null && (
        <span data-ammo className="text-[9px] font-semibold leading-3">{slot.ammo}/{slot.ammoCapacity}</span>
      )}
      {slot && open && <SlotDetails slot={slot} id={detailsId} />}
    </li>
  );
});

export function WeaponBar({ view, onOpenBackpack = () => {} }: WeaponBarProps) {
  const [openSlot, setOpenSlot] = useState<number | null>(null);
  const toggleSlot = useCallback((index: number, open: boolean) => setOpenSlot(open ? index : null), []);
  const backpackFull = (view.backpack ?? []).every((slot) => slot !== null);

  return (
    <div data-hud="weapon-row" className="flex max-w-full items-center gap-1">
      <ol aria-label="Barra de armas" className="flex max-w-full gap-1">
        {view.slots.map((weapon, index) => (
          <SlotCell
            key={index}
            index={index}
            weapon={weapon}
            slot={view.slotDetails[index]}
            selected={index === view.selectedSlot}
            open={openSlot === index}
            onOpen={toggleSlot}
          />
        ))}
      </ol>
      <span className="flex shrink-0 items-center gap-2 pl-2 sm:gap-3 sm:pl-3">
        <HudShortcut frame="mochila" label="Mochila" hotkey="TAB" onOpen={onOpenBackpack} data={{ "data-backpack-button": "" }} warn={backpackFull} />
      </span>
    </div>
  );
}
