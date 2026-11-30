import { SHOP_TABS, type ShopTab } from "@/app/lib/shop-tabs";

type Props = { tab: ShopTab; onPick: (tab: ShopTab) => void };

// Abas da loja: "Todos" e uma por categoria.
export function ShopTabsBar({ tab, onPick }: Props) {
  return (
    <nav role="tablist" aria-label="Categorias" className="pixel-scroll flex gap-1 overflow-x-auto">
      {SHOP_TABS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={tab === id}
          onClick={(event) => {
            event.currentTarget.blur();
            onPick(id);
          }}
          className={`shrink-0 border-4 px-3 py-1.5 text-sm font-bold uppercase tracking-wide ${
            tab === id ? "border-cave-gold bg-violet-700 text-white" : "border-cave-stone-dark bg-cave-void/85 text-violet-300 hover:border-cave-stone"
          }`}
        >
          {label}
        </button>
      ))}
    </nav>
  );
}
