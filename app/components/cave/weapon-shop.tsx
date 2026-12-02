"use client";

import { useEffect, useState } from "react";
import { SHOP_ITEMS } from "@/app/game/shop";
import { flyToAmmo, flyToSlot } from "@/app/lib/fly-to-slot";
import { itemsOfTab, searchItems, SHOP_TABS, type ShopTab } from "@/app/lib/shop-tabs";
import type { ShopItem, ShopItemId } from "@/app/types/shop";
import { ShopDetails } from "./shop-details";
import { ShopFrame } from "./shop-frame";
import { ShopGrid } from "./shop-grid";
import { ShopHeader } from "./shop-header";
import { ShopMenu } from "./shop-menu";

type WeaponShopProps = {
  points: number;
  // Material industrial (a bateria custa também).
  industrial?: number;
  // O time já tem armazém: só se compra um (o do time).
  warehouseBuilt?: boolean;
  // Perto da loja da própria casa: só aí o catálogo compra; longe, é só consulta.
  canBuy: boolean;
  // Barra e mochila sem espaço livre: nada pode ser comprado.
  slotsFull: boolean;
  // Primeiro espaço livre da barra (-1 se cheia): para onde o item comprado voa.
  // Barra cheia: ele voa para a mochila.
  nextSlot?: number;
  onBuy: (item: ShopItemId) => void;
  onClose: () => void;
};

// Por que o item não pode ser comprado agora (null = pode).
function blockedReason(item: ShopItem, points: number, industrial: number, slotsFull: boolean, warehouseBuilt: boolean, canBuy: boolean): string | null {
  if (item.build && warehouseBuilt) return "Seu time já tem um armazém";
  // Munição e o armazém não ocupam espaço: só precisam de materiais.
  if (slotsFull && !item.pack && !item.build) return "Barra e mochila cheias";
  if (points < item.weapon.price) return `Faltam ${item.weapon.price - points} de materiais`;
  const lacking = item.weapon.industrialPrice ?? 0;
  if (industrial < lacking) return `Faltam ${lacking - industrial} de industrial`;
  // Por último: longe da loja o catálogo mostra antes o que falta, que é o que se quer saber de longe.
  return canBuy ? null : "Compre perto da loja";
}

// Loja (be14): armas e equipamentos prontos, pagos com materiais. O visual
// imita o mapa: moldura de parede e fundo de chão da caverna. Quem decide a compra
// é o servidor; aqui o botão só evita pedidos inúteis.
export function WeaponShop({ points, industrial = 0, warehouseBuilt = false, canBuy, slotsFull, nextSlot = -1, onBuy, onClose }: WeaponShopProps) {
  const [tab, setTab] = useState<ShopTab>("todos");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<ShopItemId | null>(null);

  // Esc fecha a loja (com ela aberta, as teclas do jogo ficam paradas).
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Compra liberada pelo botão: o ícone voa para onde vai parar enquanto o servidor confirma
  // (a barra de armas, ou o contador de munição do tipo comprado).
  function handleBuy(id: ShopItemId) {
    const icon = document.querySelector<HTMLElement>("[data-shop-icon] [data-item-icon]");
    const bought = SHOP_ITEMS.find((item) => item.id === id);
    if (icon && bought?.pack) flyToAmmo(icon, bought.pack.kind, bought.pack.amount);
    else if (icon && !slotsFull && !bought?.build) flyToSlot(icon, nextSlot + 1);
    onBuy(id);
  }

  const items = searchItems(itemsOfTab(SHOP_ITEMS, tab), query);
  const counts = Object.fromEntries(SHOP_TABS.map(({ id }) => [id, itemsOfTab(SHOP_ITEMS, id).length])) as Record<ShopTab, number>;
  const selected = items.find((item) => item.id === selectedId) ?? null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/90 p-3 sm:p-6">
      <ShopFrame wide>
        <ShopHeader points={points} industrial={industrial} canBuy={canBuy} onClose={onClose} />
        <div className="grid gap-3 md:h-[35rem] md:grid-cols-[14rem_1fr_18rem]">
          <ShopMenu tab={tab} counts={counts} onPick={setTab} />
          <ShopGrid items={items} selectedId={selected?.id ?? null} onPick={setSelectedId} query={query} onQuery={setQuery} />
          <ShopDetails
            item={selected}
            reason={selected ? blockedReason(selected, points, industrial, slotsFull, warehouseBuilt, canBuy) : null}
            onBuy={handleBuy}
          />
        </div>
      </ShopFrame>
    </div>
  );
}
