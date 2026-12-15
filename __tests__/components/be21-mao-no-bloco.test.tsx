import { act, render } from "@testing-library/react";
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
  purchases: 0,
  health: 100,
  dashes: 0,
};

const sprite = (container: HTMLElement) => container.querySelector<HTMLElement>("[data-player]")!;
const arm = (container: HTMLElement) => container.querySelector<SVGGElement>('[data-part="arm-weapon"]')!;

describe("a mão vai até o bloco (be21)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-237 com a mira à direita, o golpe para cima leva o braço para cima e depois o rosto volta à mira", () => {
    const { container, rerender } = render(<PlayerSprite sprite={BASE} self lookAngle={0} />);
    expect(sprite(container)).toHaveAttribute("data-look", "right");

    rerender(<PlayerSprite sprite={{ ...BASE, punches: 1, hitAngle: -90 }} self lookAngle={0} />);
    expect(sprite(container)).toHaveAttribute("data-pose", "batendo");
    expect(sprite(container)).toHaveAttribute("data-look", "up");
    expect(arm(container).style.getPropertyValue("--reach-x")).toBe("0");
    expect(arm(container).style.getPropertyValue("--reach-y")).toBe("-20");

    act(() => jest.advanceTimersByTime(250));
    expect(sprite(container)).toHaveAttribute("data-pose", "parado");
    expect(sprite(container)).toHaveAttribute("data-look", "right");
  });

  it("@spec:AC-237 golpe na diagonal leva o braço na diagonal", () => {
    const { container, rerender } = render(<PlayerSprite sprite={BASE} self lookAngle={0} />);
    rerender(<PlayerSprite sprite={{ ...BASE, punches: 1, hitAngle: 45 }} self lookAngle={0} />);
    expect(arm(container).style.getPropertyValue("--reach-x")).toBe("14");
    expect(arm(container).style.getPropertyValue("--reach-y")).toBe("14");
  });

  it("@spec:AC-238 cada golpe refaz o braço com a animação de soco ligada", () => {
    const { container, rerender } = render(<PlayerSprite sprite={BASE} self lookAngle={0} />);
    rerender(<PlayerSprite sprite={{ ...BASE, punches: 1, hitAngle: 0 }} self lookAngle={0} />);
    const first = arm(container);
    expect(sprite(container)).toHaveClass("sprite-punching");

    act(() => jest.advanceTimersByTime(100));
    rerender(<PlayerSprite sprite={{ ...BASE, punches: 2, hitAngle: 0 }} self lookAngle={0} />);
    const second = arm(container);
    expect(second).not.toBe(first);
    expect(sprite(container)).toHaveClass("sprite-punching");
    expect(second).toHaveClass("sprite-arm");
  });
});
