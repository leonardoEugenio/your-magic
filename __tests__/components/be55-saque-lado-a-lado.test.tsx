import { render, screen, within } from "@testing-library/react";
import { InventoryScreen } from "@/app/components/cave/inventory-screen";
import type { GravePanelView, PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

const empty = (n: number) => Array.from({ length: n }, () => null);

function panel(): GravePanelView {
  const slots: (SlotView | null)[] = empty(9);
  slots[0] = { name: "Espada", weaponType: "melee" } as unknown as SlotView;
  return { graveId: 7, owner: "morgana", slots, backpack: empty(27), armor: null };
}

function renderInventory(extra: Partial<PlayerView> = {}) {
  const view = { team: "azul", self: { username: "leo" }, slotDetails: empty(9), selectedSlot: 0, backpack: empty(27), armor: null, points: 0, industrial: 0, ...extra } as unknown as PlayerView;
  const handlers = { onMove: jest.fn(), onQuick: jest.fn(), onSell: jest.fn(), onDiscard: jest.fn(), onLoot: jest.fn(), onTransfer: jest.fn(), onSelect: jest.fn(), onClose: jest.fn() };
  render(<InventoryScreen view={view} {...handlers} />);
  return within(screen.getByRole("dialog", { name: "Inventário" }));
}

describe("be55 — saque com os dois inventários lado a lado", () => {
  it("@spec:AC-522 no saque, o próprio inventário à esquerda e a lápide à direita, cada um com o nome em cima", () => {
    const dialog = renderInventory({ gravePanel: panel() });
    const own = dialog.getByRole("region", { name: "Mochila de leo" });
    const grave = dialog.getByRole("region", { name: "Lápide de morgana" });

    // Lado a lado: as duas colunas no mesmo grid de 2 colunas, a do jogador primeiro (à esquerda).
    const columns = own.parentElement!;
    expect(grave.parentElement).toBe(columns);
    expect(columns).toHaveClass("grid", "md:grid-cols-2");
    expect([...columns.children]).toEqual([own, grave]);

    // O nome no topo de cada coluna.
    expect(own.firstElementChild).toHaveTextContent("Mochila de leo");
    expect(grave.firstElementChild).toHaveTextContent("Lápide de morgana");

    // À esquerda, os itens do jogador: mochila, barra e armadura.
    for (const name of ["Mochila", "Barra de atalhos", "Armadura"]) expect(within(own).getByRole("list", { name })).toBeInTheDocument();
    // Sem o boneco grande e sem os recursos, para caber na tela; e a janela fica larga.
    expect(dialog.queryByRole("complementary", { name: "Personagem" })).toBeNull();
    expect(dialog.queryByText("Seus recursos")).toBeNull();
    expect(screen.getByRole("dialog", { name: "Inventário" })).toHaveClass("max-w-6xl");
  });

  it("@spec:AC-523 em tela estreita as colunas se empilham, primeiro a do jogador e depois a lápide", () => {
    const dialog = renderInventory({ gravePanel: panel() });
    const columns = dialog.getByRole("region", { name: "Mochila de leo" }).parentElement!;
    // Sem `md:` o grid tem uma coluna só (uma embaixo da outra), na ordem do HTML.
    expect(columns.className.split(" ").filter((name) => name.startsWith("grid-cols"))).toEqual([]);
    expect(columns.firstElementChild).toHaveAttribute("aria-label", "Mochila de leo");
  });

  it("@spec:AC-524 sem saque, o inventário continua com o boneco e sem o título Mochila de {nome}", () => {
    const dialog = renderInventory();
    expect(dialog.getByRole("complementary", { name: "Personagem" })).toBeInTheDocument();
    expect(dialog.queryByRole("region", { name: /Mochila de/ })).toBeNull();
    expect(dialog.getByText("Seus recursos")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Inventário" })).toHaveClass("max-w-4xl");
  });
});
