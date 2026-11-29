import { render } from "@testing-library/react";
import { DEBRIS_COLORS, WallDebris } from "@/app/components/cave/wall-debris";
import { brokenWalls, DEBRIS_MS } from "@/app/hooks/use-cave-motion";
import type { PlayerView } from "@/app/types/cave";

// Só o que brokenWalls lê: as linhas e a origem da janela.
const view = (rows: string[]) => ({ rows, origin: { x: 0, y: 0 } }) as unknown as PlayerView;

// jsdom devolve a cor em rgb(): converte o hex para comparar.
function rgb(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
}

describe("destroços de todo material (be21)", () => {
  it("@spec:AC-239 parede roxa, bloco escuro e minério que viram caminho entram na lista, com o material", () => {
    const broken = brokenWalls(view(["#Di.X"]), view(["....X"]));
    expect(broken).toEqual([
      { x: 0, y: 0, char: "#" },
      { x: 1, y: 0, char: "D" },
      { x: 2, y: 0, char: "i" },
    ]);
  });

  it("@spec:AC-240 pelo menos 8 pedaços de tamanhos diferentes, na cor do material, com poeira e clarão, em ~450 ms", () => {
    expect(DEBRIS_MS).toBe(450);
    const cases = [["#", "wall"], ["D", "dark"], ["i", "ore"]] as const;
    for (const [char, material] of cases) {
      const { container, unmount } = render(<WallDebris char={char} />);
      const pieces = [...container.querySelectorAll<HTMLElement>('[data-part="debris"]')];
      expect(pieces.length).toBeGreaterThanOrEqual(8);
      expect(new Set(pieces.map((piece) => piece.style.width)).size).toBeGreaterThan(2);
      const palette = DEBRIS_COLORS[material].map(rgb);
      expect(pieces.every((piece) => palette.includes(piece.style.backgroundColor))).toBe(true);
      expect(container.querySelector('[data-part="debris-dust"]')).toBeInTheDocument();
      expect(container.querySelector('[data-part="debris-flash"]')).toBeInTheDocument();
      expect(container.querySelector("[data-debris-material]")).toHaveAttribute("data-debris-material", material);
      unmount();
    }
    // Cada material tem a sua cor: roxo, cinza-azulado e laranja.
    expect(new Set(Object.values(DEBRIS_COLORS).map((colors) => colors[1])).size).toBe(3);
  });
});
