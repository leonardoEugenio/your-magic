"use client";

import { useEffect } from "react";
import { SHOP_ITEMS } from "@/app/game/shop";
import type { ShopItem, ShopItemId } from "@/app/types/shop";
import { WeaponIcon } from "./item-icon";
import { MatterIcon } from "./hud-icons";

type WeaponShopProps = {
  points: number;
  // Material industrial (a bateria custa também).
  industrial?: number;
  // Barra sem espaço livre: nada pode ser comprado.
  slotsFull: boolean;
  onBuy: (item: ShopItemId) => void;
  onClose: () => void;
};

const CATEGORY_LABEL: Record<ShopItem["category"], string> = { arma: "Arma", equipamento: "Equipamento" };

// Por que o item não pode ser comprado agora (null = pode).
function blockedReason(item: ShopItem, points: number, industrial: number, slotsFull: boolean): string | null {
  if (slotsFull) return "Barra cheia";
  if (points < item.weapon.price) return `Faltam ${item.weapon.price - points} de matéria`;
  const lacking = item.weapon.industrialPrice ?? 0;
  if (industrial < lacking) return `Faltam ${lacking - industrial} de industrial`;
  return null;
}

// Loja (be14): armas e equipamentos prontos, pagos com pontos de matéria.
// Quem decide a compra é o servidor; aqui o botão só evita pedidos inúteis.
export function WeaponShop({ points, industrial = 0, slotsFull, onBuy, onClose }: WeaponShopProps) {
  // Esc ou B fecham a loja (com ela aberta, as teclas do jogo ficam paradas).
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" || event.key.toLowerCase() === "b") {
        event.preventDefault();
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-auto bg-cave-void/90 p-4">
      <section
        role="dialog"
        aria-label="Loja"
        className="flex w-full max-w-2xl flex-col gap-4 rounded-2xl border-2 border-violet-400/70 bg-cave-panel p-4 text-violet-100 shadow-[0_0_24px_rgba(168,85,247,0.45)] sm:p-6"
      >
        <h2 className="text-2xl font-extrabold text-white">Loja</h2>
        <p className="-mt-2 flex items-center gap-2 text-sm">
          <MatterIcon className="h-5 w-5" />
          Pontos de matéria: <strong className="text-cave-gold">{points}</strong>
        </p>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {SHOP_ITEMS.map((item) => (
            <ShopCard key={item.id} item={item} reason={blockedReason(item, points, industrial, slotsFull)} onBuy={onBuy} />
          ))}
        </ul>

        <button
          type="button"
          onClick={onClose}
          className="self-center rounded border-2 border-cave-stone bg-cave-panel px-4 py-2 hover:brightness-125 active:translate-y-px"
        >
          Fechar
        </button>
      </section>
    </div>
  );
}

type ShopCardProps = { item: ShopItem; reason: string | null; onBuy: (item: ShopItemId) => void };

// Um item da loja: nome, categoria, descrição, preço e o botão de compra.
function ShopCard({ item, reason, onBuy }: ShopCardProps) {
  return (
    <li
      aria-label={item.weapon.name}
      data-shop-item={item.id}
      className="flex flex-col gap-2 rounded-xl border-2 border-cave-stone/80 bg-cave-void/60 p-3"
    >
      <div className="flex items-center gap-2">
        <WeaponIcon name={item.weapon.name} type={item.weapon.weapon_type} className="h-10 w-10 shrink-0" />
        <h3 className="text-lg font-bold text-white">{item.weapon.name}</h3>
        <span className="ml-auto text-xs uppercase tracking-wide text-violet-300">{CATEGORY_LABEL[item.category]}</span>
      </div>
      <p className="text-sm text-violet-200">{item.weapon.description}</p>
      <p className="flex items-center gap-1 text-sm">
        <MatterIcon className="h-4 w-4" />
        <strong className="text-cave-gold">{item.weapon.price}</strong> de matéria
        {item.weapon.industrialPrice ? (
          <>
            {" + "}
            <strong className="text-cyan-300">{item.weapon.industrialPrice}</strong> industrial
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
        className="mt-auto rounded-lg bg-purple-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-purple-500 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-purple-700"
      >
        {reason ?? "Comprar"}
      </button>
    </li>
  );
}
