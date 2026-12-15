import { act, render } from "@testing-library/react";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import type { Direction, SpriteState } from "@/app/types/cave";

const BASE: SpriteState = {
  username: "merlin",
  team: "vermelho",
  facing: "left",
  weapon: "soco",
  weaponType: "corpo_a_corpo",
  steps: 0,
  punches: 0,
  purchases: 0,
};

const ANGLE_OF: Record<Direction, number> = { right: 0, down: 90, left: 180, up: -90 };

function parts(container: HTMLElement) {
  const sprite = container.querySelector<HTMLElement>("[data-player]")!;
  return {
    sprite,
    nose: container.querySelector('[data-part="nose"]'),
    eyes: container.querySelectorAll('[data-part="eye"]'),
    band: container.querySelector('[data-part="band"]')!,
    arm: container.querySelector('[data-part="arm"]')!,
  };
}

describe("rosto que segue a mira (be15)", () => {
  it("@spec:AC-162 andando para a esquerda com a mira à direita, o rosto olha para a direita e as pernas andam", () => {
    jest.useFakeTimers();
    const { container, rerender } = render(<PlayerSprite sprite={BASE} self lookAngle={0} />);
    // Um passo para a esquerda: o boneco entra na pose de andar.
    rerender(<PlayerSprite sprite={{ ...BASE, steps: 1 }} self lookAngle={0} />);

    const { sprite, nose, arm } = parts(container);
    expect(sprite).toHaveAttribute("data-facing", "left"); // o passo
    expect(sprite).toHaveAttribute("data-look", "right"); // o rosto
    expect(sprite).toHaveAttribute("data-pose", "andando");
    expect(sprite).toHaveClass("sprite-walking");
    // Nariz para fora do corpo à direita; braço do lado de trás (esquerda).
    expect(nose).toHaveAttribute("x", "16");
    expect(arm).toHaveAttribute("x", "1");
    act(() => jest.advanceTimersByTime(300));
    jest.useRealTimers();
  });

  it("@spec:AC-162 vale para as quatro direções: o rosto vai para a direção mais próxima da mira", () => {
    const cases: [number, Direction][] = [
      [0, "right"], [44, "right"], [46, "down"], [90, "down"], [134, "down"],
      [136, "left"], [180, "left"], [-179, "left"], [-134, "up"], [-90, "up"], [-46, "up"], [-44, "right"],
    ];
    for (const [angle, expected] of cases) {
      const { container, unmount } = render(<PlayerSprite sprite={{ ...BASE, facing: "down" }} lookAngle={angle} />);
      expect(parts(container).sprite).toHaveAttribute("data-look", expected);
      unmount();
    }
  });

  it("@spec:AC-162 o desenho do rosto, da faixa e do braço muda junto com a mira", () => {
    const expectations: Record<Direction, { nose: string | null; eyes: number; band: string; arm: string }> = {
      right: { nose: "16", eyes: 1, band: "3", arm: "1" },
      left: { nose: "2.5", eyes: 1, band: "3", arm: "16" },
      down: { nose: null, eyes: 2, band: "3", arm: "1" },
      up: { nose: null, eyes: 0, band: "4", arm: "1" },
    };
    for (const direction of Object.keys(expectations) as Direction[]) {
      // O passo é sempre para baixo; só a mira muda.
      const { container, unmount } = render(<PlayerSprite sprite={{ ...BASE, facing: "down" }} lookAngle={ANGLE_OF[direction]} />);
      const { nose, eyes, band, arm } = parts(container);
      const expected = expectations[direction];
      expect(nose?.getAttribute("x") ?? null).toBe(expected.nose);
      expect(eyes).toHaveLength(expected.eyes);
      expect(band).toHaveAttribute("height", expected.band);
      expect(arm).toHaveAttribute("x", expected.arm);
      unmount();
    }
  });

  it("@spec:AC-163 o boneco de outro jogador olha para a mira que o servidor mandou", () => {
    const { container } = render(<PlayerSprite sprite={{ ...BASE, facing: "right", lookAngle: -90 }} />);
    expect(parts(container).sprite).toHaveAttribute("data-look", "up");
  });

  it("@spec:AC-162 sem mira conhecida, o rosto olha para a direção do passo, como antes", () => {
    const { container } = render(<PlayerSprite sprite={{ ...BASE, facing: "down" }} />);
    expect(parts(container).sprite).toHaveAttribute("data-look", "down");
  });
});
