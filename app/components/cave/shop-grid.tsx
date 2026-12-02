import type { ShopItem, ShopItemId } from "@/app/types/shop";
import { ShopSearch } from "./shop-search";
import { ItemIcon, WeaponIcon } from "./item-icon";

type Props = {
  items: ShopItem[];
  selectedId: ShopItemId | null;
  onPick: (id: ShopItemId) => void;
  query: string;
  onQuery: (query: string) => void;
};

// Busca e grade de itens da aba: um quadrado por item, com o ícone, o nome e o preço (material e, nos itens que pedem, também o industrial).
export function ShopGrid({ items, selectedId, onPick, query, onQuery }: Props) {
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <ShopSearch value={query} onChange={onQuery} />
      <ul className="grid min-h-48 flex-1 grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] pixel-scroll content-start gap-2 overflow-y-auto bg-cave-void/70 p-3">
        {items.map((item) => (
          <li key={item.id} className="flex">
            <ShopSlot item={item} selected={selectedId === item.id} onPick={onPick} />
          </li>
        ))}
        {items.length === 0 && (
          <li className="col-span-full p-4 text-center text-sm text-violet-300">
            {query.trim() !== "" ? "Nenhum item com esse nome." : "Nada por aqui ainda — em breve."}
          </li>
        )}
      </ul>
    </div>
  );
}

function ShopSlot({ item, selected, onPick }: { item: ShopItem; selected: boolean; onPick: (id: ShopItemId) => void }) {
  return (
    <button
      type="button"
      aria-label={item.weapon.name}
      aria-pressed={selected}
      data-shop-item={item.id}
      onClick={(event) => {
        event.currentTarget.blur();
        onPick(item.id);
      }}
      className={`flex w-full flex-col items-center gap-1 border-4 bg-cave-ink p-2 text-center hover:brightness-125 ${selected ? "border-cave-gold" : "border-cave-stone-dark"}`}
    >
      <WeaponIcon name={item.weapon.name} type={item.weapon.weapon_type} className="h-12 w-12" />
      <span className="flex min-h-[2.25rem] items-center text-xs font-bold leading-tight text-white [overflow-wrap:anywhere]">{item.weapon.name}</span>
      <span className="mt-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs">
        <span className="flex items-center gap-1 text-cave-gold">
          <ItemIcon frame="material" className="h-3 w-3" />
          {item.weapon.price}
        </span>
        {item.weapon.industrialPrice ? (
          <span className="flex items-center gap-1 text-cyan-300">
            <ItemIcon frame="industrial" className="h-3 w-3" />
            {item.weapon.industrialPrice}
          </span>
        ) : null}
      </span>
    </button>
  );
}
