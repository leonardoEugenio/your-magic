import { CATEGORY_LABEL } from "@/app/lib/shop-tabs";
import { shopStats } from "@/app/lib/shop-stats";
import type { ShopItem, ShopItemId } from "@/app/types/shop";
import type { Weapon } from "@/app/types/weapon";
import { ItemIcon, WeaponIcon } from "./item-icon";

function StatList({ weapon }: { weapon: Weapon }) {
  return (
    <dl className="flex flex-col gap-1 border-t-2 border-cave-stone-dark pt-2 text-sm">
      {shopStats(weapon).map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-2">
          <dt className="text-violet-300">{label}</dt>
          <dd className="font-bold text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Pacote de munição: quantas balas vêm (vão direto para o seu estoque, sem ocupar espaço).
function PackInfo({ amount }: { amount: number }) {
  return (
    <dl className="flex flex-col gap-1 border-t-2 border-cave-stone-dark pt-2 text-sm">
      <div className="flex justify-between gap-2">
        <dt className="text-violet-300">Balas</dt>
        <dd className="font-bold text-white">{amount}</dd>
      </div>
    </dl>
  );
}

// O que o item mostra além da descrição: balas do pacote, nada para o armazém (só descrição) ou as características da arma.
function ItemInfo({ item }: { item: ShopItem }) {
  if (item.pack) return <PackInfo amount={item.pack.amount} />;
  return item.build ? null : <StatList weapon={item.weapon} />;
}

type Props = { item: ShopItem | null; reason: string | null; onBuy: (item: ShopItemId) => void };

// Telinha do lado da loja: características do item escolhido e o botão de comprar.
export function ShopDetails({ item, reason, onBuy }: Props) {
  if (!item) {
    return (
      <aside data-shop-details="empty" className="flex min-h-[26rem] items-center md:min-h-0 justify-center border-4 border-cave-stone-dark bg-cave-void/80 p-6 text-center text-sm text-violet-300">
        Escolha um item para ver as informações dele.
      </aside>
    );
  }
  const { weapon } = item;
  return (
    <aside data-shop-details={item.id} className="flex min-h-[26rem] flex-col gap-3 overflow-hidden border-4 border-cave-stone bg-cave-void/85 p-4 shadow-[inset_0_0_0_2px_#1c1326] md:min-h-0">
      <div className="flex items-center gap-3">
        <span data-shop-icon className="grid h-16 w-16 shrink-0 place-items-center border-2 border-cave-stone-dark bg-cave-ink">
          <WeaponIcon name={weapon.name} type={weapon.weapon_type} className="h-12 w-12" />
        </span>
        <div>
          <h3 className="text-xl font-extrabold text-white">{weapon.name}</h3>
          <p className="text-xs uppercase tracking-widest text-violet-300">{CATEGORY_LABEL[item.category]}</p>
        </div>
      </div>
      <div className="flex pixel-scroll min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
        <p className="text-sm leading-snug text-violet-200">{weapon.description}</p>
        <ItemInfo item={item} />
      </div>
      <p className="flex shrink-0 flex-wrap items-center gap-1 border-t-2 border-cave-stone-dark pt-2 text-sm">
        <ItemIcon frame="material" className="h-4 w-4" />
        <strong className="text-cave-gold">{weapon.price}</strong> {weapon.price === 1 ? "material" : "materiais"}
        {weapon.industrialPrice ? (
          <>
            {" + "}
            <ItemIcon frame="industrial" className="h-4 w-4" />
            <strong className="text-cyan-300">{weapon.industrialPrice}</strong> industrial
          </>
        ) : null}
      </p>
      <button
        type="button"
        disabled={reason !== null}
        onClick={(event) => {
          // Sem foco no botão, o Espaço do jogo não o aciona de novo.
          event.currentTarget.blur();
          onBuy(item.id);
        }}
        className="h-12 shrink-0 border-4 border-amber-300 bg-amber-600 px-3 text-base font-extrabold uppercase tracking-wide text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.35)] hover:brightness-110 active:translate-y-0.5 disabled:cursor-not-allowed disabled:border-cave-stone-dark disabled:bg-cave-stone-dark disabled:text-violet-300 disabled:hover:brightness-100"
      >
        {reason ?? (item.build ? "Comprar e colocar" : "Comprar")}
      </button>
    </aside>
  );
}
