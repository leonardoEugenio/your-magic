import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ForgeReveal, PARTICLE_DURATION_MS, REVEAL_DURATION_MS, revealParticles } from "@/app/components/cave/forge-reveal";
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
    // Pixel art (54a04c4): o ícone é o desenho da arma na folha de itens.
    expect(card.querySelector("[data-item-icon]")).not.toBeNull();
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

  it("@spec:AC-120 explosão de 32+ partículas em todas as direções, variadas e que somem antes do cartão", () => {
    const particles = revealParticles();
    expect(particles.length).toBeGreaterThanOrEqual(32);
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      expect(particles.some((p) => Math.sign(p.x) === sx && Math.sign(p.y) === sy)).toBe(true);
    }
    expect(new Set(particles.map((p) => p.size)).size).toBeGreaterThan(2);
    expect(new Set(particles.map((p) => Math.round(Math.hypot(p.x, p.y) / 10))).size).toBeGreaterThan(5);
    expect(new Set(particles.map((p) => p.color))).toEqual(new Set(["#fbbf24", "#a855f7", "#f5f3ff", "#c4b5fd"]));
    expect(Math.max(...particles.map((p) => p.delayMs)) + PARTICLE_DURATION_MS).toBeLessThanOrEqual(1200);

    render(<ForgeReveal slot={sword} onClose={jest.fn()} />);
    expect(screen.getByTestId("reveal-particles").querySelectorAll("[data-particle].reveal-particle")).toHaveLength(particles.length);
  });
});
