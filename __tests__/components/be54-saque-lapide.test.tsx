import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Graves } from "@/app/components/cave/graves";
import { HelpHints } from "@/app/components/cave/help-hints";
import { InventoryScreen } from "@/app/components/cave/inventory-screen";
import { fKeyAction } from "@/app/lib/f-key";
import type { GravePanelView, PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

// be54: a lápide no mapa, o balão "F: Saquear corpo" e o painel da lápide no inventário (T-203).

function slot(name: string): SlotView {
  return { name, weaponType: "corpo_a_corpo", description: "", price: 0, progress: 0, status: "pronta", ammo: null, ammoCapacity: null, ammoCost: null } as unknown as SlotView;
}

// jsdom não tem PointerEvent: sem ele o evento perde clientX/button e o arrasto não começa (como no be45).
if (typeof window.PointerEvent === "undefined") {
  (window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = class PointerEvent extends MouseEvent {};
}

const empty = (length: number) => Array.from({ length }, () => null) as (SlotView | null)[];

function panel(): GravePanelView {
  const slots = empty(9);
  slots[0] = slot("Espada");
  return { graveId: 7, owner: "morgana", slots, backpack: empty(27), armor: slot("Armadura de Pedra Leve") };
}

const base = { team: "vermelho", origin: { x: 10, y: 10 }, players: [], houses: [] } as unknown as PlayerView;
const view = (extra: Partial<PlayerView>) => ({ ...base, ...extra }) as PlayerView;

function inventoryView(extra: Partial<PlayerView> = {}): PlayerView {
  return { team: "azul", self: {}, slotDetails: empty(9), selectedSlot: 0, backpack: empty(27), armor: null, points: 0, industrial: 0, ...extra } as unknown as PlayerView;
}

function renderInventory(extra: Partial<PlayerView>) {
  const handlers = { onMove: jest.fn(), onQuick: jest.fn(), onSell: jest.fn(), onDiscard: jest.fn(), onLoot: jest.fn(), onTransfer: jest.fn(), onSelect: jest.fn(), onClose: jest.fn() };
  render(<InventoryScreen view={inventoryView(extra)} {...handlers} />);
  return handlers;
}

describe("be54 lápide e saque na tela", () => {
  it("@spec:AC-516 a tela desenha a lápide que vem na view, presa ao mapa", () => {
    const { container } = render(<Graves view={view({ graves: [{ id: 1, x: 2, y: 3, owner: "morgana" }] })} />);
    const grave = container.querySelector<HTMLElement>('[data-grave="morgana"]')!;
    expect(grave.querySelector('[data-item-icon="lapide"]')).not.toBeNull();
    expect(grave.style.left).toBe("calc(var(--cell) * 12)");
    expect(grave.style.top).toBe("calc(var(--cell) * 13)");
  });

  it("@spec:AC-517 perto da lápide, o balão em cima dela diz F: Saquear corpo e o F vai para o servidor", () => {
    const hinted = view({ lootHint: { at: { x: 4, y: 3 } } });
    render(<HelpHints view={hinted} />);
    const balloon = screen.getByRole("status");
    expect(balloon).toHaveAttribute("data-hud", "loot-hint");
    expect(balloon).toHaveAttribute("data-at", "4,3");
    expect(balloon.textContent).toBe("F: Saquear corpo");
    expect(fKeyAction(hinted)).toBe("server");
  });

  it("@spec:AC-518 saqueando, o balão conta os segundos; o painel Lápide de {nome} mostra os itens", () => {
    jest.useFakeTimers();
    const looting = view({ lootHint: { at: { x: 4, y: 3 }, remainingMs: 3_000 } });
    render(<HelpHints view={looting} />);
    expect(screen.getByRole("status").textContent).toBe("Saqueando…3 s");
    act(() => jest.advanceTimersByTime(1_100));
    expect(screen.getByRole("status").textContent).toBe("Saqueando…2 s");
    // Saqueando, o F não faz nada (nem detona o C4).
    expect(fKeyAction(looting)).toBe("none");
    jest.useRealTimers();

    renderInventory({ gravePanel: panel() });
    const section = screen.getByRole("region", { name: "Lápide de morgana" });
    expect(within(section).getByRole("listitem", { name: "Espada" })).toBeInTheDocument();
    expect(within(section).getByRole("listitem", { name: "Armadura de Pedra Leve" })).toBeInTheDocument();
    expect(fKeyAction(view({ gravePanel: panel() }))).toBe("grave");
  });

  it("@spec:AC-520 arrastar um item da lápide para um espaço do inventário pede o item ao servidor", () => {
    const handlers = renderInventory({ gravePanel: panel() });
    const section = screen.getByRole("region", { name: "Lápide de morgana" });
    const sword = within(section).getByRole("listitem", { name: "Espada" });
    const target = screen.getByRole("list", { name: "Barra de atalhos" }).querySelectorAll("li")[3];
    document.elementFromPoint = jest.fn(() => target);

    fireEvent.pointerDown(sword, { button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(window, { clientX: 200, clientY: 200 });
    fireEvent.pointerUp(window, { clientX: 200, clientY: 200 });

    expect(handlers.onLoot).toHaveBeenCalledWith(7, { area: "barra", index: 0 }, { area: "barra", index: 3 });
    expect(handlers.onMove).not.toHaveBeenCalled();
  });

  it("@spec:AC-521 sem o saque feito (ou longe), o inventário não mostra o painel da lápide", () => {
    renderInventory({});
    expect(screen.queryByRole("region", { name: /Lápide de/ })).toBeNull();
  });
});
