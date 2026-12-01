"use client";

import { ItemIcon } from "@/app/components/cave/item-icon";
import { warehouseStockOf, playerStockOf } from "@/app/lib/resource-view";
import type { PlayerView } from "@/app/types/cave";
import { RESOURCE_LABEL, type ResourceId, type TransferAmount, type TransferDirection } from "@/app/types/resources";

type Transfer = (resource: ResourceId, amount: TransferAmount, direction: TransferDirection) => void;

// Quadro do ícone de cada recurso (itens.png).
const ICON: Record<ResourceId, string> = {
  materiais: "material",
  industrial: "industrial",
  "municao-leve": "municao-leve",
  "municao-media": "municao-media",
  "municao-pesada": "municao-pesada",
};

// Os recursos em dois grupos: o que constrói e o que recarrega as armas.
const GROUPS: { title: string; ids: ResourceId[] }[] = [
  { title: "Materiais", ids: ["materiais", "industrial"] },
  { title: "Munições", ids: ["municao-leve", "municao-media", "municao-pesada"] },
];

const AMOUNT_BUTTONS: { amount: TransferAmount; label: string; title: string }[] = [
  { amount: "one", label: "1", title: "Passar um" },
  { amount: "half", label: "½", title: "Passar a metade" },
  { amount: "all", label: "Tudo", title: "Passar tudo" },
];

type ButtonsProps = { resource: ResourceId; have: number; direction: TransferDirection; onTransfer: Transfer };

// Os três botões (um, metade, tudo) de um lado do armazém; sem nada para passar ficam apagados.
function TransferButtons({ resource, have, direction, onTransfer }: ButtonsProps) {
  const ordered = direction === "deposit" ? AMOUNT_BUTTONS : [...AMOUNT_BUTTONS].reverse();
  return (
    <span className="flex gap-1">
      {ordered.map(({ amount, label, title }) => (
        <button
          key={amount}
          type="button"
          disabled={have <= 0}
          title={`${title}: ${direction === "deposit" ? "para o armazém" : "para você"}`}
          data-transfer={`${direction}-${resource}-${amount}`}
          onClick={(event) => {
            // Sem foco no botão, o Espaço do jogo não o aciona de novo.
            event.currentTarget.blur();
            onTransfer(resource, amount, direction);
          }}
          className="min-w-8 border-2 border-cave-stone bg-cave-panel px-1.5 py-0.5 text-xs font-bold text-white shadow-[inset_0_-2px_0_rgba(0,0,0,0.4)] hover:border-cave-gold disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-cave-stone"
        >
          {label}
        </button>
      ))}
    </span>
  );
}

type RowProps = { view: PlayerView; resource: ResourceId; warehouse: boolean; onTransfer: Transfer };

// Uma linha: ícone, nome, o que você tem e, perto do armazém, os botões de passar e o que o armazém guarda.
function ResourceRow({ view, resource, warehouse, onTransfer }: RowProps) {
  const own = playerStockOf(view, resource);
  const stored = warehouseStockOf(view, resource);
  return (
    <li data-resource={resource} className="flex items-center gap-2 bg-[#1c1326] px-2 py-1">
      <ItemIcon frame={ICON[resource]} className="h-7 w-7 shrink-0" />
      <span className="min-w-0 flex-1 truncate text-xs text-violet-100">{RESOURCE_LABEL[resource]}</span>
      <strong data-own={own} className="w-9 text-right text-sm text-cave-gold">{own}</strong>
      {warehouse && (
        <>
          <TransferButtons resource={resource} have={own} direction="deposit" onTransfer={onTransfer} />
          <span aria-hidden="true" className="text-violet-400">⇄</span>
          <TransferButtons resource={resource} have={stored} direction="withdraw" onTransfer={onTransfer} />
          <strong data-stored={stored} className="w-9 text-sm text-cyan-300">{stored}</strong>
        </>
      )}
    </li>
  );
}

// Recursos do jogador, em dois grupos (materiais e munições). Perto do armazém (dentro da casa),
// cada linha mostra também o estoque dele e os botões para passar um, a metade ou tudo para o armazém e de
// volta; longe dele, só os seus saldos.
export function ResourcesPanel({ view, onTransfer }: { view: PlayerView; onTransfer: Transfer }) {
  const warehouse = view.warehouse?.near === true;
  return (
    <section aria-label={warehouse ? "Armazém" : "Recursos"} data-resources={warehouse ? "warehouse" : "own"} className="flex flex-col gap-2 bg-black/30 p-2">
      <header className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-widest text-violet-300">
        <ItemIcon frame={warehouse ? "armazem" : "mochila"} className="h-5 w-5" />
        <span>{warehouse ? "Você" : "Seus recursos"}</span>
        {warehouse && <span className="ml-auto text-cave-gold">Armazém</span>}
      </header>
      {GROUPS.map(({ title, ids }) => (
        <div key={title} data-group={title} className="flex flex-col gap-1">
          <h3 className="px-1 text-[10px] font-bold uppercase tracking-widest text-violet-400">{title}</h3>
          <ul className="flex flex-col gap-1">
            {ids.map((resource) => <ResourceRow key={resource} view={view} resource={resource} warehouse={warehouse} onTransfer={onTransfer} />)}
          </ul>
        </div>
      ))}
      {!warehouse && <p className="px-1 text-[11px] text-violet-300">Chegue perto do armazém, dentro da sua casa, para guardar recursos (F ou Tab).</p>}
    </section>
  );
}
