import { act, render, screen } from "@testing-library/react";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import type { SpriteState } from "@/app/types/cave";

const BASE: SpriteState = {
  username: "merlin",
  team: "vermelho",
  facing: "right",
  weapon: "soco",
  weaponType: "corpo_a_corpo",
  steps: 0,
  punches: 0,
  forges: 0, health: 100, dashes: 0,
};

function spriteEl() {
  return screen.getByRole("img", { name: "Você" }).closest("[data-player]")!;
}

describe("boneco com a arma criada", () => {
  it("@spec:AC-062 a mão mostra o desenho do tipo da arma", () => {
    const { container, rerender } = render(
      <PlayerSprite sprite={{ ...BASE, weapon: "Arco de gelo", weaponType: "projetil" }} self />,
    );
    expect(container.querySelector('[data-part="weapon-projetil"]')).toBeInTheDocument();
    expect(container.querySelector('[data-part="fist"]')).not.toBeInTheDocument();
    expect(spriteEl()).toHaveAttribute("data-weapon-type", "projetil");

    rerender(<PlayerSprite sprite={{ ...BASE, weapon: "Bomba", weaponType: "explosiva" }} self />);
    expect(container.querySelector('[data-part="weapon-explosiva"]')).toBeInTheDocument();

    rerender(<PlayerSprite sprite={BASE} self />);
    expect(container.querySelector('[data-part="fist"]')).toBeInTheDocument();

    rerender(<PlayerSprite sprite={{ ...BASE, weapon: null, weaponType: null }} self />);
    expect(container.querySelector('[data-part^="weapon-"], [data-part="fist"]')).not.toBeInTheDocument();
  });

  it("@spec:AC-062 quem enxerga o boneco vê o mesmo desenho", () => {
    const { container } = render(<PlayerSprite sprite={{ ...BASE, weapon: "Raio", weaponType: "raio" }} />);
    expect(container.querySelector('[data-part="weapon-raio"]')).toBeInTheDocument();
  });

  it("@spec:AC-044 arma pronta faz o boneco brilhar roxo por cerca de 600 ms", () => {
    jest.useFakeTimers();
    const { rerender } = render(<PlayerSprite sprite={BASE} self />);
    expect(spriteEl()).not.toHaveAttribute("data-forging");

    rerender(<PlayerSprite sprite={{ ...BASE, forges: 1, health: 100, dashes: 0 }} self />);
    expect(spriteEl()).toHaveAttribute("data-forging", "true");
    expect(spriteEl()).toHaveClass("sprite-forging");

    act(() => jest.advanceTimersByTime(650));
    expect(spriteEl()).not.toHaveAttribute("data-forging");
    jest.useRealTimers();
  });
});
