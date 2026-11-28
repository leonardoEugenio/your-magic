"use client";

import { useState } from "react";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView, WeaponType } from "@/app/types/weapon";

type WeaponBarProps = {
  view: PlayerView;
};

export const WEAPON_TYPE_LABEL: Record<WeaponType, string> = {
  corpo_a_corpo: "corpo a corpo",
  projetil: "projétil",
  explosiva: "explosiva",
  raio: "raio",
  area: "área",
};

// Barra de progresso da arma em construção: pontos de matéria já postos / preço.
function SlotProgress({ slot }: { slot: SlotView }) {
  const percent = Math.round((slot.progress / slot.price) * 100);
  return (
    <span
      role="progressbar"
      aria-label={`Construindo ${slot.name}`}
      aria-valuemin={0}
      aria-valuemax={slot.price}
      aria-valuenow={slot.progress}
      className="relative block h-3 w-full overflow-hidden rounded bg-neutral-300 text-[9px] leading-3"
    >
      <span className="absolute inset-y-0 left-0 bg-purple-600" style={{ width: `${percent}%` }} />
      <span className="relative block text-center font-semibold text-black">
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
      className="absolute bottom-full left-1/2 z-20 mb-1 w-48 -translate-x-1/2 rounded bg-neutral-900 p-2 text-left text-xs text-white shadow"
    >
      <strong className="block">{slot.name}</strong>
      {slot.description && <span className="block">{slot.description}</span>}
      <span className="block">Tipo: {WEAPON_TYPE_LABEL[slot.weaponType]}</span>
      <span className="block">Preço: {slot.price} pontos de matéria</span>
    </span>
  );
}

type SlotCellProps = {
  index: number;
  weapon: string | null;
  slot: SlotView | null;
  selected: boolean;
  open: boolean;
  onOpen: (open: boolean) => void;
};

function SlotCell({ index, weapon, slot, selected, open, onOpen }: SlotCellProps) {
  const detailsId = `slot-details-${index + 1}`;
  // Mouse por cima ou foco do teclado abrem os detalhes.
  const show = () => slot && onOpen(true);
  const hide = () => onOpen(false);
  const tone = selected ? "border-amber-400 bg-amber-100 text-black" : "border-neutral-500 bg-neutral-100 text-neutral-700";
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
      className={`relative flex h-14 w-14 shrink-0 flex-col items-center justify-between rounded border-2 p-1 text-xs ${tone}`}
    >
      <span className="self-start font-bold">{index + 1}</span>
      <span className="w-full truncate text-center">{weapon}</span>
      {slot?.status === "construindo" && <SlotProgress slot={slot} />}
      {slot?.status === "pronta" && slot.ammo !== null && (
        <span data-ammo className="text-[9px] font-semibold leading-3">{slot.ammo}/{slot.ammoCapacity}</span>
      )}
      {slot && open && <SlotDetails slot={slot} id={detailsId} />}
    </li>
  );
}

export function WeaponBar({ view }: WeaponBarProps) {
  const [openSlot, setOpenSlot] = useState<number | null>(null);

  return (
    <ol aria-label="Barra de armas" className="flex max-w-full gap-1 overflow-x-auto sm:overflow-visible">
      {view.slots.map((weapon, index) => (
        <SlotCell
          key={index}
          index={index}
          weapon={weapon}
          slot={view.slotDetails[index]}
          selected={index === view.selectedSlot}
          open={openSlot === index}
          onOpen={(open) => setOpenSlot(open ? index : null)}
        />
      ))}
    </ol>
  );
}
