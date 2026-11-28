import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ForgeReveal, REVEAL_DURATION_MS } from "@/app/components/cave/forge-reveal";
import type { SlotView } from "@/app/types/weapon";

const sword: SlotView = {
  name: "Arma espada 3",
  weaponType: "corpo_a_corpo",
  description: "",
  price: 3,
  progress: 3,
  status: "pronta",
  ammo: null,
  ammoCapacity: null,
  ammoCost: null,
};

describe("revelação da arma criada", () => {
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-109 @spec:AC-105 o cartão mostra ícone, nome, tipo e custo", () => {
    render(<ForgeReveal slot={sword} onClose={jest.fn()} />);
    const card = screen.getByRole("status", { name: "Arma criada" });
    expect(card).toHaveTextContent("Arma espada 3");
    expect(card).toHaveTextContent("Tipo: corpo a corpo");
    expect(card).toHaveTextContent("custa 3 pontos de matéria");
    expect(card.querySelector('[data-icon="weapon"] [data-part="weapon-corpo_a_corpo"]')).not.toBeNull();
  });

  it("@spec:AC-109 some sozinho depois de 2,5 s", () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    render(<ForgeReveal slot={sword} onClose={onClose} />);
    act(() => jest.advanceTimersByTime(REVEAL_DURATION_MS - 100));
    expect(onClose).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(100));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("@spec:AC-109 clicar no cartão fecha antes do tempo", async () => {
    const onClose = jest.fn();
    render(<ForgeReveal slot={sword} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
