import type { ShopItem, ShopItemId } from "@/app/types/shop";
import { MatterIcon } from "./hud-icons";
import { WeaponIcon } from "./item-icon";

type Props = { items: ShopItem[]; selectedId: ShopItemId | null; onPick: (id: ShopItemId) => void };

// Grade de itens da aba: um quadrado por item, com o ícone, o nome e o preço.
export function ShopGrid({ items, selectedId, onPick }: Props) {
  return (
    <ul className="grid min-h-48 grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] pixel-scroll content-start gap-2 overflow-y-auto bg-cave-void/70 p-3">
      {items.map((item) => (
        <li key={item.id}>
          <ShopSlot item={item} selected={selectedId === item.id} onPick={onPick} />
        </li>
      ))}
      {items.length === 0 && <li className="col-span-full p-4 text-center text-sm text-violet-300">Nada por aqui ainda — em breve.</li>}
    </ul>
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
      className={`flex w-full flex-col items-center gap-1 border-4 bg-cave-ink p-2 hover:brightness-125 ${selected ? "border-cave-gold" : "border-cave-stone-dark"}`}
    >
      <WeaponIcon name={item.weapon.name} type={item.weapon.weapon_type} className="h-12 w-12" />
      <span className="text-xs font-bold text-white">{item.weapon.name}</span>
      <span className="flex items-center gap-1 text-xs text-cave-gold">
        <MatterIcon className="h-3 w-3" />
        {item.weapon.price}
      </span>
    </button>
  );
}
