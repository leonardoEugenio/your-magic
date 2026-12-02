"use client";

import { CoinIcon, TrashIcon } from "@/app/components/cave/hud-icons";
import { ResourceAmount } from "@/app/components/cave/resource-amount";
import type { ItemZone } from "@/app/hooks/use-item-drag";
import type { SlotView } from "@/app/types/weapon";

type Props = {
  // O item sendo arrastado (null sem arrasto).
  dragged: SlotView | null;
  // A área debaixo do ponteiro durante o arrasto.
  over: ItemZone | null;
  // Perto da loja da própria casa (só lá se vende).
  canSell: boolean;
};

const HINT = "Arraste um item até aqui";

// be45: faixa embaixo do inventário com as áreas "Vender" (moeda) e "Jogar fora"
// (lixeira). Só mostram: quem decide é o servidor, ao soltar o item (useItemDrag).
// Clicar nelas não faz nada.
export function ItemDropZones({ dragged, over, canSell }: Props) {
  return (
    <div aria-label="Vender ou jogar fora" className="grid grid-cols-2 gap-1 border-t-4 border-[#0e0914] bg-black/30 p-1.5">
      <Zone zone="vender" title="Vender" icon={<CoinIcon className="h-6 w-6" />} active={over === "vender" && !!dragged} dimmed={!canSell}>
        <SellText dragged={over === "vender" ? dragged : null} canSell={canSell} />
      </Zone>
      <Zone zone="jogar-fora" title="Jogar fora" icon={<TrashIcon className="h-6 w-6" />} active={over === "jogar-fora" && !!dragged} dimmed={false}>
        <span>{HINT}</span>
      </Zone>
    </div>
  );
}

type ZoneProps = { zone: ItemZone; title: string; icon: React.ReactNode; active: boolean; dimmed: boolean; children: React.ReactNode };

function Zone({ zone, title, icon, active, dimmed, children }: ZoneProps) {
  const tone = active ? "border-[#fbbf24] bg-[#2c1f3d]" : "border-t-[#0e0914] border-l-[#0e0914] border-b-[#6b4f8a] border-r-[#6b4f8a] bg-[#1c1326]";
  return (
    <section data-item-zone={zone} aria-label={title} className={`flex min-h-16 select-none items-center gap-2 border-4 px-2 py-1 ${tone} ${dimmed ? "opacity-40" : ""}`}>
      {icon}
      <div className="flex min-w-0 flex-col">
        <strong className="text-xs font-extrabold uppercase tracking-widest text-white">{title}</strong>
        <span className="flex flex-wrap items-center gap-2 text-[11px] text-violet-300">{children}</span>
      </div>
    </section>
  );
}

// O que a área "Vender" diz: longe da loja, onde vender; com um item por cima, quanto ele
// vale (ou que não vende); sem nada, a dica de arrastar.
function SellText({ dragged, canSell }: { dragged: SlotView | null; canSell: boolean }) {
  if (!canSell) return <span>Só na loja da sua casa</span>;
  if (!dragged) return <span>{HINT}</span>;
  const value = dragged.sellValue;
  if (!value) return <span>Não vende</span>;
  return (
    <>
      <span>Vender por</span>
      <ResourceAmount icon="material" label="Materiais" amount={value.matter} />
      {value.industrial > 0 && <ResourceAmount icon="industrial" label="Industrial" amount={value.industrial} />}
    </>
  );
}
