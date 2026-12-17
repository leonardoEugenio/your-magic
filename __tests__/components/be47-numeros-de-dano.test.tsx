import { act, render } from "@testing-library/react";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import type { SpriteState } from "@/app/types/cave";

function dummy(health: number, extra: Partial<SpriteState> = {}): SpriteState {
  return { username: "Espantalho vermelho", team: "azul", facing: "down", weapon: null, weaponType: null, steps: 0, punches: 0, purchases: 0, health, dashes: 0, dummy: true, ...extra };
}

const numbers = (container: HTMLElement) => [...container.querySelectorAll("[data-damage-number]")].map((node) => node.textContent);

describe("be47 — o dano aparece em cima do espantalho", () => {
  it("@spec:AC-477 cada queda de vida mostra -N que some em menos de 1 s; vida subindo não mostra", () => {
    jest.useFakeTimers();
    const { container, rerender } = render(<PlayerSprite sprite={dummy(100)} />);
    expect(numbers(container)).toEqual([]);

    rerender(<PlayerSprite sprite={dummy(72)} />);
    expect(numbers(container)).toEqual(["-28"]);
    act(() => {
      jest.advanceTimersByTime(300);
    });
    rerender(<PlayerSprite sprite={dummy(57)} />);
    expect(numbers(container)).toEqual(["-28", "-15"]);
    expect(container.querySelector("[data-damage-number]")).toHaveClass("damage-number");

    act(() => {
      jest.advanceTimersByTime(999);
    });
    expect(numbers(container)).toEqual([]);

    // Voltou com a vida cheia: nada.
    rerender(<PlayerSprite sprite={dummy(100)} />);
    expect(numbers(container)).toEqual([]);

    // Jogador de verdade não mostra números.
    const real = render(<PlayerSprite sprite={dummy(100, { dummy: undefined })} />);
    real.rerender(<PlayerSprite sprite={dummy(72, { dummy: undefined })} />);
    expect(numbers(real.container)).toEqual([]);
    jest.useRealTimers();
  });
});
