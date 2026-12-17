import { render, screen } from "@testing-library/react";
import { BuildCard } from "@/app/components/cave/build-card";
import { ShopGrid } from "@/app/components/cave/shop-grid";
import { SHOP_ITEMS } from "@/app/game/shop";

// be52: o card da grade da loja mostra o material industrial ao lado da matéria.

function renderGrid() {
  render(<ShopGrid items={[...SHOP_ITEMS]} selectedId={null} onPick={() => {}} query="" onQuery={() => {}} />);
}

describe("be52 — industrial no card da loja", () => {
  it("@spec:AC-506 o card da Pistola mostra 14 de matéria e 5 de industrial; o da Espada só a matéria", () => {
    renderGrid();
    const pistol = screen.getByRole("button", { name: "Pistola" });
    const matter = pistol.querySelector('[data-item-icon="material"]')!.parentElement!;
    const industrial = pistol.querySelector('[data-item-icon="industrial"]')!.parentElement!;
    expect(matter).toHaveTextContent("14");
    expect(industrial).toHaveTextContent("5");

    const sword = screen.getByRole("button", { name: "Espada" });
    expect(sword.querySelector('[data-item-icon="material"]')!.parentElement).toHaveTextContent("12");
    expect(sword.querySelector('[data-item-icon="industrial"]')).toBeNull();
  });
});

describe("be52 — preço no card da construção", () => {
  it.each([
    ["muro", "Muro", "5"],
    ["portao", "Portão", "10"],
  ] as const)("@spec:AC-507 o card de construção do %s mostra o preço novo", (type, name, cost) => {
    render(<BuildCard type={type} team="vermelho" warehouse={{ points: 100, industrial: 0 }} />);
    const card = screen.getByRole("region", { name: `Construindo: ${name}` });
    expect(card.querySelector('[data-item-icon="material"]')!.parentElement).toHaveTextContent(cost);
  });
});
