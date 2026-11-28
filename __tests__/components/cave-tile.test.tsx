import { render } from "@testing-library/react";
import { CaveTile } from "@/app/components/cave/cave-tile";
import { pebblesAt } from "@/app/lib/cave-art";

// Primeira célula do mapa (varrendo) que tem pedrinhas / que não tem.
function findCell(withPebbles: boolean): [number, number] {
  for (let y = 0; y < 60; y++) for (let x = 0; x < 100; x++) if (pebblesAt(x, y).length > 0 === withPebbles) return [x, y];
  throw new Error("nenhuma célula encontrada");
}

describe("tile da caverna", () => {
  it("@spec:AC-078 chão roxo escuro com as pedrinhas da célula, e nada além de pedras", () => {
    const [x, y] = findCell(true);
    const { container } = render(<CaveTile kind="floor" x={x} y={y} />);
    expect(container.querySelector('[data-tile="floor"] rect')).toHaveAttribute("fill", "#3b2a4f");
    const decor = container.querySelectorAll("[data-decor]");
    expect(decor).toHaveLength(pebblesAt(x, y).length);
    decor.forEach((el) => expect(el).toHaveAttribute("data-decor", "pedra"));

    const [ex, ey] = findCell(false);
    const empty = render(<CaveTile kind="floor" x={ex} y={ey} />);
    expect(empty.container.querySelectorAll("[data-decor]")).toHaveLength(0);
  });

  it("@spec:AC-079 parede com contorno escuro, topo claro e face da frente só com chão abaixo", () => {
    const { container, rerender } = render(<CaveTile kind="wall" x={4} y={9} />);
    const stone = container.querySelector('[data-part="stone"]')!;
    expect(stone.querySelector("rect")).toHaveAttribute("fill", "#1c1326");
    expect(container.querySelectorAll("path").length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('[data-face="front"]')).not.toBeInTheDocument();

    rerender(<CaveTile kind="wall" x={4} y={9} front rim />);
    const front = container.querySelector('[data-face="front"]')!;
    expect(front).toBeInTheDocument();
    expect(front.querySelector("rect")).toHaveAttribute("fill", "#4a3563");
    expect(container.querySelector('[data-part="rim"]')).toBeInTheDocument();
  });

  it("@spec:AC-079 rocha da borda é mais escura que a parede comum", () => {
    const luminance = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const wall = render(<CaveTile kind="wall" x={7} y={7} />).container.querySelector('[data-part="stone"]')!;
    const rock = render(<CaveTile kind="rock" x={7} y={7} />).container.querySelector('[data-part="stone"]')!;
    expect(luminance(rock.getAttribute("data-top")!)).toBeLessThan(luminance(wall.getAttribute("data-top")!));
  });
});
