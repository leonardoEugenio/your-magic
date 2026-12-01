import { SHOP_CATEGORIES, type ShopCategory, type ShopItem } from "@/app/types/shop";

// Abas da loja: "Todos" (a primeira, aberta ao entrar) e uma por categoria.
export type ShopTab = "todos" | ShopCategory;

export const SHOP_TABS: readonly { id: ShopTab; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "ferramenta", label: "Ferramentas" },
  { id: "arma", label: "Armas" },
  { id: "municao", label: "Munição" },
  { id: "armadura", label: "Armaduras" },
  { id: "pocao", label: "Poções" },
  { id: "explosivo", label: "Explosivos" },
  { id: "mundo", label: "Itens do mundo" },
];

export const CATEGORY_LABEL: Record<ShopCategory, string> = {
  ferramenta: "Ferramenta",
  arma: "Arma",
  municao: "Munição",
  armadura: "Armadura",
  pocao: "Poção",
  explosivo: "Explosivo",
  mundo: "Item do mundo",
};

// Itens da aba, na ordem das categorias (e, dentro delas, a do catálogo).
export function itemsOfTab(items: readonly ShopItem[], tab: ShopTab): ShopItem[] {
  const wanted = tab === "todos" ? SHOP_CATEGORIES : [tab];
  return wanted.flatMap((category) => items.filter((item) => item.category === category));
}
