"use client";

import { GravePanel } from "@/app/components/cave/grave-panel";
import { InventoryHero } from "@/app/components/cave/inventory-hero";
import { InventorySlot } from "@/app/components/cave/inventory-slot";
import { ItemDropZones } from "@/app/components/cave/item-drop-zones";
import { ResourcesPanel } from "@/app/components/cave/resources-panel";
import { ItemIcon } from "@/app/components/cave/item-icon";
import { CloseIcon } from "@/app/components/cave/hud-icons";
import { ShopFrame } from "@/app/components/cave/shop-frame";
import { SlotIcon } from "@/app/components/cave/weapon-bar";
import { useItemDrag, type Dragging, type ItemZone } from "@/app/hooks/use-item-drag";
import type { ItemArea, ItemRef } from "@/app/game/inventory";
import type { ResourceId, TransferAmount, TransferDirection } from "@/app/types/resources";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

type Props = {
  view: PlayerView;
  onMove: (from: ItemRef, to: ItemRef) => void;
  onQuick: (from: ItemRef) => void;
  // be45: soltou o item na área "Vender" ou "Jogar fora" (o servidor decide).
  onSell: (from: ItemRef) => void;
  onDiscard: (from: ItemRef) => void;
  // be54: arrastou um item do painel da lápide para um espaço do próprio inventário.
  onLoot: (graveId: number, from: ItemRef, to: ItemRef) => void;
  // Armazém: passa um recurso (um, metade ou tudo) do jogador para o armazém ou de volta.
  onTransfer: (resource: ResourceId, amount: TransferAmount, direction: TransferDirection) => void;
  // Clique num atalho da barra: ele vai para a mão (o boneco do lado mostra na hora).
  onSelect: (slot: number) => void;
  onClose: () => void;
};

// Item em cada lugar do inventário, pela view.
function itemAt(view: PlayerView, at: ItemRef): SlotView | null {
  if (at.area === "armadura") return view.armor ?? null;
  return (at.area === "barra" ? view.slotDetails : view.backpack ?? [])[at.index] ?? null;
}

// Inventário (Tab), no jeito do Minecraft: a mochila em 3 fileiras de 9 em cima, a
// barra de atalhos (1 a 9) embaixo e, à direita, o boneco com a arma da mão e o
// espaço da armadura. Arrastar troca de lugar; botão direito manda para o outro lado.
// No saque (be55), a janela larga mostra o próprio inventário e a lápide lado a lado.
type SlotProps = (area: ItemArea, index: number) => React.ComponentProps<typeof InventorySlot>;

export function InventoryScreen({ view, onMove, onQuick, onSell, onDiscard, onLoot, onTransfer, onSelect, onClose }: Props) {
  const onZone = (zone: ItemZone, from: ItemRef) => (zone === "vender" ? onSell(from) : onDiscard(from));
  const { dragging, begin } = useItemDrag(onMove, (at) => at.area === "barra" && onSelect(at.index), onZone);
  const lifted = (at: ItemRef) => dragging?.from.area === at.area && dragging.from.index === at.index;
  const slotProps: SlotProps = (area, index) => {
    const at = { area, index };
    return { at, slot: itemAt(view, at), lifted: lifted(at), onBegin: begin, onQuick };
  };
  const ghost = dragging && itemAt(view, dragging.from);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/85 p-3 sm:p-6" onContextMenu={(event) => event.preventDefault()}>
      <ShopFrame label="Inventário" wide={view.gravePanel !== undefined}>
        <InventoryHeader onClose={onClose} />
        {view.gravePanel ? (
          // be55: no saque, o próprio inventário à esquerda e a lápide à direita (embaixo, em tela estreita).
          <div className="grid gap-3 md:grid-cols-2 md:items-start">
            <LootOwnColumn view={view} slotProps={slotProps} dragging={dragging} />
            <GravePanel panel={view.gravePanel} onLoot={onLoot} />
          </div>
        ) : (
          <div className="flex flex-col-reverse gap-4 md:flex-row md:items-stretch">
            <LeftColumn view={view} slotProps={slotProps} dragging={dragging} onTransfer={onTransfer} />
            <CharacterPanel view={view} slotProps={slotProps} />
          </div>
        )}
      </ShopFrame>
      {ghost && (
        <span aria-hidden="true" className="pointer-events-none fixed z-50 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ left: dragging.x, top: dragging.y }}>
          <SlotIcon slot={ghost} weapon={ghost.name} />
        </span>
      )}
    </div>
  );
}

// A mochila e a barra de atalhos, e embaixo os recursos (com o armazém, quando se está perto dele).
type LeftColumnProps = { view: PlayerView; slotProps: SlotProps; dragging: Dragging | null; onTransfer: Props["onTransfer"] };

function LeftColumn({ view, slotProps, dragging, onTransfer }: LeftColumnProps) {
  return (
    <div className="flex w-full flex-col gap-3 md:w-[40rem]">
      <ItemGrids view={view} slotProps={slotProps} dragging={dragging} />
      <ResourcesPanel view={view} onTransfer={onTransfer} />
    </div>
  );
}

// be55: a coluna do próprio jogador no saque, com o nome em cima (como "Lápide de {nome}" ao lado).
// Sem o boneco grande e sem o painel de recursos, para caber na tela; a armadura fica ao lado da mochila.
function LootOwnColumn({ view, slotProps, dragging }: Omit<LeftColumnProps, "onTransfer">) {
  return (
    <section aria-label={`Mochila de ${view.self.username}`} data-own-panel className="flex flex-col gap-3 bg-black/30 p-1.5">
      <header className="flex items-center gap-2 px-1">
        <ItemIcon frame="mochila" className="h-6 w-6" />
        <h3 className="text-sm font-extrabold uppercase tracking-widest text-white">Mochila de {view.self.username}</h3>
      </header>
      <div className="flex gap-1">
        <div className="min-w-0 flex-1">
          <ItemGrids view={view} slotProps={slotProps} dragging={dragging} />
        </div>
        <ol aria-label="Armadura" className="w-14 shrink-0 self-start pt-1.5">
          <InventorySlot {...slotProps("armadura", 0)} />
        </ol>
      </div>
    </section>
  );
}

function InventoryHeader({ onClose }: { onClose: () => void }) {
  return (
    <header className="flex items-center gap-3 bg-cave-void/80 px-3 py-2">
      <ItemIcon frame="mochila" className="h-8 w-8" />
      <h2 className="text-2xl font-extrabold uppercase tracking-widest text-white">Mochila</h2>
      <p className="hidden text-xs text-violet-300 sm:block">Arraste para mover, vender ou jogar fora · botão direito: manda para a barra ou para a mochila</p>
      <button type="button" aria-label="Fechar o inventário" title="Fechar (Tab ou Esc)" onClick={onClose} className="ml-auto grid h-10 w-10 place-items-center border-4 border-cave-stone bg-cave-panel shadow-[inset_0_-3px_0_rgba(0,0,0,0.4)] hover:border-red-400 hover:bg-red-900/70 active:translate-y-0.5">
        <CloseIcon className="h-4 w-4" />
      </button>
    </header>
  );
}

// A mochila, em 3 fileiras de 9, em cima e a barra de atalhos embaixo, separada por uma faixa escura.
// Logo abaixo da barra ficam as áreas de vender e jogar fora (be45).
function ItemGrids({ view, slotProps, dragging }: { view: PlayerView; slotProps: SlotProps; dragging: Dragging | null }) {
  return (
    <div className="flex w-full flex-col justify-between gap-3">
      <ol aria-label="Mochila" className="grid grid-cols-9 gap-1 bg-black/30 p-1.5">
        {Array.from({ length: view.backpack?.length ?? 0 }, (_, index) => <InventorySlot key={index} {...slotProps("mochila", index)} />)}
      </ol>
      <ol aria-label="Barra de atalhos" className="grid grid-cols-9 gap-1 border-t-4 border-[#0e0914] bg-black/30 p-1.5">
        {view.slotDetails.map((_, index) => <InventorySlot key={index} {...slotProps("barra", index)} shortcut={index + 1} selected={index === view.selectedSlot} />)}
      </ol>
      <ItemDropZones dragged={dragging ? itemAt(view, dragging.from) : null} over={dragging?.over ?? null} canSell={view.canSell ?? false} />
    </div>
  );
}

// O boneco de frente com a arma da mão e o espaço único da armadura.
function CharacterPanel({ view, slotProps }: { view: PlayerView; slotProps: SlotProps }) {
  const held = view.slotDetails[view.selectedSlot];
  return (
    <aside aria-label="Personagem" className="flex flex-row items-center justify-center gap-4 bg-black/30 p-3 md:w-48 md:flex-col">
      <InventoryHero team={view.team} weapon={view.self.weapon} weaponType={view.self.weaponType} armor={view.self.armor} />
      <p className="text-center text-xs text-violet-200">{held ? `Na mão: ${held.name}` : "Mãos vazias"}</p>
      <span className="text-[11px] font-bold uppercase tracking-widest text-violet-300">Armadura</span>
      <ol aria-label="Armadura" className="w-14">
        <InventorySlot {...slotProps("armadura", 0)} />
      </ol>
    </aside>
  );
}
