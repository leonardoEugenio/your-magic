"use client";

import { InventorySlot } from "@/app/components/cave/inventory-slot";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { SlotIcon } from "@/app/components/cave/weapon-bar";
import { useItemDrag } from "@/app/hooks/use-item-drag";
import type { ItemArea, ItemRef } from "@/app/game/inventory";
import type { GravePanelView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

type Props = {
  panel: GravePanelView;
  // Soltou um item da lápide (`from`) num espaço do próprio inventário (`to`): o servidor decide.
  onLoot: (graveId: number, from: ItemRef, to: ItemRef) => void;
};

const noop = () => {};

function itemAt(panel: GravePanelView, at: ItemRef): SlotView | null {
  if (at.area === "armadura") return panel.armor;
  return (at.area === "barra" ? panel.slots : panel.backpack)[at.index] ?? null;
}

// be54: o painel "Lápide de {nome}" no inventário, depois dos 3 s do saque. Mostra a mochila, a barra e a
// armadura que ficaram na lápide. Os itens saem um por um: arrastar até um espaço vazio do próprio inventário.
export function GravePanel({ panel, onLoot }: Props) {
  const { dragging, begin } = useItemDrag((from, to) => onLoot(panel.graveId, from, to), noop, noop);
  const slotProps = (area: ItemArea, index: number) => {
    const at = { area, index };
    const lifted = dragging?.from.area === area && dragging.from.index === index;
    return { at, slot: itemAt(panel, at), lifted, onBegin: begin, onQuick: noop, grave: true };
  };
  const ghost = dragging && itemAt(panel, dragging.from);
  const empty = panel.armor === null && [...panel.slots, ...panel.backpack].every((slot) => slot === null);

  return (
    <section aria-label={`Lápide de ${panel.owner}`} data-grave-panel={panel.owner} className="flex flex-col gap-1 bg-black/30 p-1.5">
      <header className="flex items-center gap-2 px-1">
        <ItemIcon frame="lapide" className="h-6 w-6" />
        <h3 className="text-sm font-extrabold uppercase tracking-widest text-white">Lápide de {panel.owner}</h3>
        <p className="text-[11px] text-violet-300">{empty ? "Nada mais para levar" : "Arraste um item para um espaço vazio seu"}</p>
      </header>
      <div className="flex gap-1">
        <div className="flex flex-1 flex-col gap-1">
          <ol aria-label="Mochila da lápide" className="grid grid-cols-9 gap-1">
            {panel.backpack.map((_, index) => <InventorySlot key={index} {...slotProps("mochila", index)} />)}
          </ol>
          <ol aria-label="Barra da lápide" className="grid grid-cols-9 gap-1 border-t-4 border-[#0e0914] pt-1">
            {panel.slots.map((_, index) => <InventorySlot key={index} {...slotProps("barra", index)} />)}
          </ol>
        </div>
        <ol aria-label="Armadura da lápide" className="w-14 self-end">
          <InventorySlot {...slotProps("armadura", 0)} />
        </ol>
      </div>
      {ghost && (
        <span aria-hidden="true" className="pointer-events-none fixed z-50 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: dragging.x, top: dragging.y }}>
          <SlotIcon slot={ghost} weapon={ghost.name} />
        </span>
      )}
    </section>
  );
}
