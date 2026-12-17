import { ItemIcon } from "@/app/components/cave/item-icon";
import { SHEETS } from "@/app/lib/sprites";
import { SHOP_TABS, type ShopTab } from "@/app/lib/shop-tabs";

type Props = {
  tab: ShopTab;
  counts: Record<ShopTab, number>;
  onPick: (tab: ShopTab) => void;
};

// Menu de categorias da loja: lista vertical à esquerda (emblema + nome + quantos itens). No celular vira
// uma grade de 4 colunas (emblema em cima, nome embaixo), para caber tudo sem rolar de lado.
export function ShopMenu({ tab, counts, onPick }: Props) {
  return (
    <nav role="tablist" aria-label="Categorias" aria-orientation="vertical" className="grid grid-cols-4 content-start gap-1 md:flex md:flex-col md:gap-2">
      {SHOP_TABS.map(({ id, label, icon }) => {
        const active = tab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={active}
            data-shop-tab={id}
            onClick={(event) => {
              event.currentTarget.blur();
              onPick(id);
            }}
            className={`flex min-w-0 flex-col items-center gap-0.5 border-4 px-1 py-1.5 text-center md:flex-row md:gap-2 md:px-2 md:py-1 md:text-left ${
              active
                ? "border-cave-gold bg-violet-700 text-white"
                : "border-cave-stone-dark bg-cave-void/85 text-violet-200 hover:border-cave-stone hover:text-white"
            }`}
          >
            <ItemIcon frame={icon} sheet={SHEETS.categorias} className="h-8 w-8 shrink-0 md:h-10 md:w-10" />
            <span className="min-w-0 flex-1 text-[0.65rem] font-bold uppercase leading-tight md:text-[0.8rem] md:tracking-normal">{label}</span>
            <span className={`hidden shrink-0 px-1.5 text-xs font-bold md:block ${active ? "bg-violet-900 text-cave-gold" : "bg-cave-ink text-violet-300"}`}>
              {counts[id]}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
