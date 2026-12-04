import { fireEvent, render, screen, within } from "@testing-library/react";
import { InventoryScreen } from "@/app/components/cave/inventory-screen";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

// be45: áreas "Vender" e "Jogar fora" embaixo do inventário (T-187).

function slot(name: string, extra: Partial<SlotView> = {}): SlotView {
  return {
    name,
    weaponType: "corpo-a-corpo",
    description: "",
    price: 0,
    progress: 0,
    status: "pronta",
    ammo: null,
    ammoCapacity: null,
    ammoCost: null,
    ...extra,
  } as SlotView;
}

const ESPADA = slot("Espada", { sellValue: { matter: 4, industrial: 1 } });
const ARMA_IA = slot("Lâmina Arcana");
const ARMADURA = slot("Armadura de couro", { sellValue: { matter: 5, industrial: 0 } });

function makeView(extra: Partial<PlayerView> = {}): PlayerView {
  const backpack: (SlotView | null)[] = Array.from({ length: 27 }, () => null);
  backpack[2] = ARMA_IA;
  const slotDetails: (SlotView | null)[] = Array.from({ length: 9 }, () => null);
  slotDetails[0] = ESPADA;
  return {
    team: "azul",
    self: {},
    slotDetails,
    selectedSlot: 0,
    backpack,
    armor: ARMADURA,
    points: 10,
    industrial: 0,
    canSell: true,
    ...extra,
  } as unknown as PlayerView;
}

function renderInventory(view: PlayerView = makeView()) {
  const handlers = { onMove: jest.fn(), onQuick: jest.fn(), onSell: jest.fn(), onDiscard: jest.fn(), onLoot: jest.fn(), onTransfer: jest.fn(), onSelect: jest.fn(), onClose: jest.fn() };
  render(<InventoryScreen view={view} {...handlers} />);
  return handlers;
}

const zone = (name: string) => screen.getByRole("region", { name });
const slotOf = (selector: string) => document.querySelector<HTMLElement>(selector)!;

// jsdom não tem PointerEvent: sem ele o evento perde clientX/button e o arrasto não começa.
if (typeof window.PointerEvent === "undefined") {
  (window as unknown as { PointerEvent: typeof MouseEvent }).PointerEvent = class PointerEvent extends MouseEvent {};
}

// jsdom não calcula layout: o elemento "debaixo do ponteiro" é o que o teste escolhe.
let under: Element | null = null;
beforeEach(() => {
  under = null;
  document.elementFromPoint = jest.fn(() => under);
});

// Aperta no item, arrasta até `target` (passando por cima dele) e, se `release`, solta.
function drag(from: HTMLElement, target: Element | null, release = true) {
  fireEvent.pointerDown(from, { button: 0, clientX: 10, clientY: 10 });
  under = target;
  fireEvent.pointerMove(window, { clientX: 200, clientY: 200 });
  if (release) fireEvent.pointerUp(window, { clientX: 200, clientY: 200 });
}

describe("be45: áreas Vender e Jogar fora no inventário", () => {
  it("@spec:AC-465 logo abaixo da barra de atalhos há Vender (moeda) e Jogar fora (lixeira) lado a lado, com a dica, e clicar não faz nada", () => {
    const handlers = renderInventory();
    const bar = screen.getByRole("list", { name: "Barra de atalhos" });
    const strip = screen.getByLabelText("Vender ou jogar fora");
    expect(bar.nextElementSibling).toBe(strip);
    const zones = strip.querySelectorAll("[data-item-zone]");
    expect([...zones].map((element) => element.getAttribute("data-item-zone"))).toEqual(["vender", "jogar-fora"]);
    expect(strip.className).toContain("grid-cols-2");
    for (const name of ["Vender", "Jogar fora"]) {
      expect(within(zone(name)).getByText("Arraste um item até aqui")).toBeInTheDocument();
      expect(zone(name).querySelector("svg")).not.toBeNull();
    }

    fireEvent.click(zone("Vender"));
    fireEvent.click(zone("Jogar fora"));
    fireEvent.pointerDown(zone("Vender"), { button: 0 });
    fireEvent.pointerUp(window);
    for (const handler of Object.values(handlers)) expect(handler).not.toHaveBeenCalled();
  });

  it("@spec:AC-460 por cima de Vender mostra 'Vender por' com os materiais e o industrial; arma da IA 'Não vende'; longe da loja fica apagada com 'Só na loja da sua casa'", () => {
    renderInventory();
    drag(slotOf('[data-item-area="barra"][data-item-index="0"]'), zone("Vender"), false);
    const sell = within(zone("Vender"));
    expect(sell.getByText("Vender por")).toBeInTheDocument();
    expect(sell.getByLabelText("Materiais: 4")).toBeInTheDocument();
    expect(sell.getByLabelText("Industrial: 1")).toBeInTheDocument();
    fireEvent.pointerUp(window);

    drag(slotOf('[data-item-area="armadura"]'), zone("Vender"), false);
    expect(within(zone("Vender")).getByLabelText("Materiais: 5")).toBeInTheDocument();
    expect(within(zone("Vender")).queryByLabelText(/Industrial/)).toBeNull();
    fireEvent.pointerUp(window);

    drag(slotOf('[data-item-area="mochila"][data-item-index="2"]'), zone("Vender"), false);
    expect(within(zone("Vender")).getByText("Não vende")).toBeInTheDocument();
    expect(within(zone("Vender")).queryByText("Vender por")).toBeNull();
    fireEvent.pointerUp(window);
  });

  it("@spec:AC-460 longe da loja a área Vender aparece apagada com 'Só na loja da sua casa'", () => {
    renderInventory(makeView({ canSell: false }));
    expect(zone("Vender").className).toContain("opacity-40");
    expect(within(zone("Vender")).getByText("Só na loja da sua casa")).toBeInTheDocument();
    drag(slotOf('[data-item-area="barra"][data-item-index="0"]'), zone("Vender"), false);
    expect(within(zone("Vender")).getByText("Só na loja da sua casa")).toBeInTheDocument();
    expect(within(zone("Vender")).queryByText("Vender por")).toBeNull();
    expect(zone("Jogar fora").className).not.toContain("opacity-40");
  });

  it("@spec:AC-461 soltar em Vender pede a venda daquele espaço (barra, mochila ou armadura) e nenhuma troca de lugar", () => {
    const handlers = renderInventory();
    drag(slotOf('[data-item-area="barra"][data-item-index="0"]'), zone("Vender"));
    drag(slotOf('[data-item-area="mochila"][data-item-index="2"]'), within(zone("Vender")).getByText("Vender"));
    drag(slotOf('[data-item-area="armadura"]'), zone("Vender"));
    expect(handlers.onSell.mock.calls).toEqual([[{ area: "barra", index: 0 }], [{ area: "mochila", index: 2 }], [{ area: "armadura", index: 0 }]]);
    expect(handlers.onMove).not.toHaveBeenCalled();
    expect(handlers.onDiscard).not.toHaveBeenCalled();
    expect(handlers.onSelect).not.toHaveBeenCalled();
  });

  it("@spec:AC-464 soltar em Jogar fora pede para largar aquele espaço e nenhuma troca de lugar", () => {
    const handlers = renderInventory();
    drag(slotOf('[data-item-area="mochila"][data-item-index="2"]'), zone("Jogar fora"));
    drag(slotOf('[data-item-area="barra"][data-item-index="0"]'), zone("Jogar fora").querySelector("svg"));
    drag(slotOf('[data-item-area="armadura"]'), zone("Jogar fora"));
    expect(handlers.onDiscard.mock.calls).toEqual([[{ area: "mochila", index: 2 }], [{ area: "barra", index: 0 }], [{ area: "armadura", index: 0 }]]);
    expect(handlers.onMove).not.toHaveBeenCalled();
    expect(handlers.onSell).not.toHaveBeenCalled();
  });
});
