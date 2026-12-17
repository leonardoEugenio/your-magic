import { SHOP_CATEGORIES, type ShopCategory, type ShopItem } from "@/app/types/shop";

// Abas da loja: "Todos" (a primeira, aberta ao entrar) e uma por categoria.
export type ShopTab = "todos" | ShopCategory;

// `icon`: o quadro do emblema da categoria em SHEETS.categorias.
export const SHOP_TABS: readonly { id: ShopTab; label: string; icon: string }[] = [
  { id: "todos", label: "Todos", icon: "todos" },
  { id: "ferramenta", label: "Ferramentas", icon: "ferramentas" },
  { id: "arma", label: "Armas", icon: "armas" },
  { id: "municao", label: "Munição", icon: "municao" },
  { id: "armadura", label: "Armaduras", icon: "armaduras" },
  { id: "pocao", label: "Poções", icon: "pocoes" },
  { id: "explosivo", label: "Explosivos", icon: "explosivos" },
  { id: "mundo", label: "Itens do mundo", icon: "mundo" },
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

// Texto sem acento nem maiúscula, para a busca achar "polcao" ou "POÇÃO" do mesmo jeito.
const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Itens cujo nome contém o que foi digitado (busca vazia: todos).
export function searchItems(items: readonly ShopItem[], query: string): ShopItem[] {
  const wanted = plain(query.trim());
  return wanted ? items.filter((item) => plain(item.weapon.name).includes(wanted)) : [...items];
}
