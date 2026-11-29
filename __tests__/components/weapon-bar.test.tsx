import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WeaponBar } from "@/app/components/cave/weapon-bar";
import type { PlayerView, SpriteState } from "@/app/types/cave";
import type { SlotView } from "@/app/types/weapon";

const SELF: SpriteState = {
  username: "merlin",
  team: "vermelho",
  facing: "right",
  weapon: "soco",
  weaponType: "corpo_a_corpo",
  steps: 0,
  punches: 0,
  forges: 0, health: 100, dashes: 0,
};

const PUNCH: SlotView = {
  name: "soco",
  weaponType: "corpo_a_corpo",
  description: "Um soco.",
  price: 0,
  progress: 0,
  status: "pronta",
  ammo: null,
  ammoCapacity: null,
  ammoCost: null,
};

function viewWith(slot2: SlotView | null): PlayerView {
  const slotDetails = [PUNCH, slot2, ...Array<null>(7).fill(null)];
  return {
    rows: [],
    origin: { x: 0, y: 0 },
    players: [],
    self: SELF,
    slots: slotDetails.map((slot) => slot?.name ?? null),
    slotDetails,
    selectedSlot: 0,
    points: 0,
    team: "vermelho",
    arrowAngle: 0,
    projectiles: [],
    cracks: [],
  };
}

describe("barra de armas", () => {
  it("@spec:AC-061 passar o mouse no espaço mostra descrição, tipo e preço", async () => {
    render(
      <WeaponBar
        view={viewWith({
          name: "Arco de gelo",
          weaponType: "projetil",
          description: "Flechas que congelam.",
          price: 12,
          progress: 12,
          status: "pronta",
          ammo: null,
          ammoCapacity: null,
          ammoCost: null,
        })}
      />,
    );
    const slot = screen.getByText("Arco de gelo").closest("li")!;
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    await userEvent.hover(slot);

    const details = screen.getByRole("tooltip");
    expect(details).toHaveTextContent("Flechas que congelam.");
    expect(details).toHaveTextContent("Tipo: projétil");
    expect(details).toHaveTextContent("Preço: 12 pontos de matéria");
    await userEvent.unhover(slot);
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
  });

  it("@spec:AC-061 o foco do teclado também mostra os detalhes", async () => {
    render(<WeaponBar view={viewWith({ ...PUNCH, name: "Lança", description: "Longa.", price: 3, progress: 3 })} />);
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("tooltip")).toHaveTextContent("Lança");
  });

  it("@spec:AC-049 arma em construção mostra a barra de progresso pontos/preço", () => {
    render(
      <WeaponBar
        view={viewWith({ ...PUNCH, name: "Lança", price: 5, progress: 2, status: "construindo" })}
      />,
    );
    const slot = screen.getByText("Lança").closest("li")!;
    const progress = within(slot).getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "2");
    expect(progress).toHaveAttribute("aria-valuemax", "5");
    expect(progress).toHaveTextContent("2/5");
    expect(slot).toHaveAttribute("data-status", "construindo");
  });

  it("@spec:AC-103 mostra 9 espaços numerados: dourado e nome no selecionado, + nos vazios", () => {
    const { rerender } = render(<WeaponBar view={viewWith(null)} />);
    const slots = within(screen.getByRole("list", { name: "Barra de armas" })).getAllByRole("listitem");
    expect(slots).toHaveLength(9);
    slots.forEach((slot, i) => expect(slot).toHaveTextContent(String(i + 1)));

    expect(slots[0]).toHaveAttribute("data-selected", "true");
    expect(slots[0]).toHaveClass("border-[#fbbf24]");
    expect(slots[0]).toHaveTextContent("soco");
    // O soco não tem desenho de arma: o espaço mostra o punho.
    expect(slots[0].querySelector("[data-icon='fist']")).toBeInTheDocument();
    for (const empty of slots.slice(1)) {
      expect(empty.querySelector("[data-icon='plus']")).toBeInTheDocument();
      expect(empty).not.toHaveClass("border-[#fbbf24]");
    }

    // Apertar 2 muda selectedSlot na view: o destaque dourado acompanha.
    rerender(<WeaponBar view={{ ...viewWith(null), selectedSlot: 1 }} />);
    const after = within(screen.getByRole("list", { name: "Barra de armas" })).getAllByRole("listitem");
    expect(after[1]).toHaveAttribute("data-selected", "true");
    expect(after[1]).toHaveClass("border-[#fbbf24]");
    expect(after[0]).toHaveAttribute("data-selected", "false");
    expect(after[0]).not.toHaveClass("border-[#fbbf24]");
  });
});
