"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";
import { SlotIcon } from "@/app/components/cave/weapon-bar";
import type { ItemRef } from "@/app/game/inventory";
import type { SlotView } from "@/app/types/weapon";

type Props = {
  at: ItemRef;
  slot: SlotView | null;
  // Número do atalho (barra de 1 a 9).
  shortcut?: number;
  // Arma na mão (o atalho escolhido na barra).
  selected?: boolean;
  // Este item está sendo arrastado (o espaço fica apagado).
  lifted?: boolean;
  onBegin: (at: ItemRef, event: React.PointerEvent) => void;
  onQuick: (at: ItemRef) => void;
  // be54: espaço do painel da lápide. Ele só serve de origem do arrasto: não é alvo de soltar
  // (atributos `data-grave-*` em vez de `data-item-*`), e o botão direito não faz nada.
  grave?: boolean;
};

// Espaço do inventário no estilo de pedra da caverna: fundo escuro afundado
// (borda escura em cima e à esquerda, clara embaixo e à direita), dourado na arma
// da mão. Botão esquerdo arrasta; clicar num atalho põe ele na mão. O botão
// direito manda o item para o outro lado.
export function InventorySlot({ at, slot, shortcut, selected = false, lifted = false, onBegin, onQuick, grave = false }: Props) {
  const tone = selected
    ? "border-[#fbbf24] shadow-[0_0_8px_#fbbf24]"
    : "border-t-[#0e0914] border-l-[#0e0914] border-b-[#6b4f8a] border-r-[#6b4f8a] hover:bg-[#2c1f3d]";
  return (
    <li
      {...(grave ? { "data-grave-area": at.area, "data-grave-index": at.index } : { "data-item-area": at.area, "data-item-index": at.index })}
      data-item={slot?.name ?? ""}
      aria-label={slot ? `${slot.name}${shortcut ? ` (atalho ${shortcut})` : ""}` : "Espaço vazio"}
      title={slot ? slot.name : undefined}
      onPointerDown={(event) => (slot || (!grave && at.area === "barra")) && onBegin(at, event)}
      onContextMenu={(event) => {
        event.preventDefault();
        if (slot && !grave) onQuick(at);
      }}
      className={`relative grid aspect-square w-full touch-none select-none place-items-center border-4 bg-[#1c1326] ${tone} ${slot || (!grave && at.area === "barra") ? "cursor-pointer" : ""}`}
    >
      {shortcut && <span className="absolute left-1 top-0.5 text-[10px] font-bold text-[#c4b5fd]">{shortcut}</span>}
      {slot && (
        <span className={`grid place-items-center ${lifted ? "opacity-30" : ""}`}>
          <SlotIcon slot={slot} weapon={slot.name} />
        </span>
      )}
      {slot?.ammo !== null && slot?.ammo !== undefined && (
        <span className="absolute bottom-0 right-1 text-[9px] font-semibold text-white [text-shadow:1px_1px_0_#000]">{slot.ammo}</span>
      )}
      {!slot && at.area === "armadura" && <ItemIcon frame="armadura-vazia" className="h-8 w-8 opacity-25" />}
    </li>
  );
}
