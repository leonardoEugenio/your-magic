import { render, screen, within } from "@testing-library/react";
import { StatusBars } from "@/app/components/cave/status-bars";
import { SlotIcon } from "@/app/components/cave/weapon-bar";
import { reserveOf } from "@/app/lib/resource-view";
import type { PlayerView } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

const PISTOL: SlotView = {
  name: "pistola",
  weaponType: "projetil",
  description: "",
  price: 6,
  progress: 6,
  status: "pronta",
  ammo: 4,
  ammoCapacity: 6,
  ammoCost: 3,
  ammoType: "leve",
};

function melee(name: string): SlotView {
  return { ...PISTOL, name, weaponType: "corpo_a_corpo", ammo: null, ammoCapacity: null, ammoCost: null, ammoType: undefined };
}

// View mínima: a arma da mão e a munição dos três tipos que o jogador leva.
function viewWith(slot: SlotView | null): PlayerView {
  return {
    slots: [slot?.name ?? null],
    slotDetails: [slot],
    selectedSlot: 0,
    ammoStock: { leve: 30, media: 12, pesada: 5 },
  } as unknown as PlayerView;
}

function ammoCell(): HTMLElement {
  return screen.getByRole("progressbar", { name: "Munição" }).closest("[data-bar='ammo']")!.parentElement as HTMLElement;
}

describe("só a munição da arma da mão (be44)", () => {
  it("@spec:AC-430 pistola na mão: antes da barra só o ícone da munição leve com quanto ele leva", () => {
    const view = viewWith(PISTOL);
    const { container } = render(<StatusBars health={100} slot={PISTOL} reserve={reserveOf(view)} />);

    const shown = container.querySelectorAll("[data-reserve]");
    expect(shown).toHaveLength(1);
    const light = shown[0] as HTMLElement;
    expect(light).toHaveAttribute("data-reserve", "leve");
    expect(light).toHaveTextContent(/^30$/);
    expect(light.querySelector("[data-item-icon='municao-leve']")).toBeInTheDocument();
    // Os contadores de munição média e pesada não aparecem.
    expect(container.querySelector("[data-reserve='media']")).not.toBeInTheDocument();
    expect(container.querySelector("[data-reserve='pesada']")).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent("12");
    expect(container.querySelector("[data-hud='ammo-stock']")).not.toBeInTheDocument();

    // Fica antes da barra de munição, no mesmo pedaço da faixa; o ícone genérico da barra saiu.
    const cell = ammoCell();
    expect(within(cell).getByTitle("Munição leve que você leva")).toBe(light);
    const bar = screen.getByRole("progressbar", { name: "Munição" });
    expect(light.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(cell.querySelectorAll("[data-bar='ammo'] > span")).toHaveLength(0);
  });

  it("@spec:AC-430 com 0 da munição leve, o contador mostra 0", () => {
    const view = { ...viewWith(PISTOL), ammoStock: { leve: 0, media: 12, pesada: 5 } } as PlayerView;
    const { container } = render(<StatusBars health={100} slot={PISTOL} reserve={reserveOf(view)} />);
    expect(container.querySelector("[data-reserve='leve']")).toHaveTextContent(/^0$/);
  });

  it("@spec:AC-431 soco (mão vazia): antes da barra o punho, sem contador de munição", () => {
    const { container } = render(<StatusBars health={100} slot={null} reserve={reserveOf(viewWith(null))} />);
    const hand = container.querySelector("[data-hand-weapon]") as HTMLElement;
    expect(hand).toHaveAttribute("data-hand-weapon", "soco");
    expect(hand.querySelector("[data-icon='fist']")).toBeInTheDocument();
    expect(container.querySelector("[data-reserve]")).not.toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Munição" });
    expect(hand.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each(["espada", "machado", "picareta", "soco"])("@spec:AC-431 %s na mão: o mesmo ícone da barra de armas, sem contador", (name) => {
    const slot = melee(name);
    const { container } = render(<StatusBars health={100} slot={slot} reserve={reserveOf(viewWith(slot))} />);
    const hand = container.querySelector("[data-hand-weapon]") as HTMLElement;
    expect(hand).toHaveAttribute("data-hand-weapon", name);
    expect(container.querySelector("[data-reserve]")).not.toBeInTheDocument();
    expect(hand).not.toHaveTextContent(/\d/);

    // O desenho é o mesmo que a barra de armas mostra no espaço da arma.
    const { container: fromBar } = render(<SlotIcon slot={slot} weapon={name} />);
    expect(hand.innerHTML).toBe(fromBar.innerHTML);
    expect(hand.querySelector("[data-item-icon], [data-icon='fist']")).toBeInTheDocument();
  });

  it("@spec:AC-432 a faixa de vida e munição não tem largura máxima própria: estica até a fileira de itens", () => {
    const { container } = render(<StatusBars health={100} slot={PISTOL} />);
    const strip = container.querySelector("[data-hud='status-bars']") as HTMLElement;
    expect(strip).toHaveClass("w-full");
    expect(strip.className).not.toMatch(/max-w-/);
  });
});
