import { tilePropsAt } from "@/app/lib/tile-knowledge";
import { tileArt, type ArtNode } from "@/app/lib/tile-art";
import type { CellChar } from "@/app/types/cave";

function find(nodes: ArtNode[], part: string): ArtNode | undefined {
  for (const node of nodes) {
    if (node.attrs["data-part"] === part) return node;
    if (node.tag === "g") {
      const found = find(node.children, part);
      if (found) return found;
    }
  }
  return undefined;
}

function artAt(char: CellChar, x = 80) {
  const props = tilePropsAt((cx, cy) => (cx === x && cy === 5 ? char : "."), x, 5);
  if (!props) throw new Error("célula sem arte");
  return { props, nodes: tileArt(props) };
}

const stoneOf = (nodes: ArtNode[]) => find(nodes, "stone")?.attrs;
const lum = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255);
};

describe("arte be19", () => {
  it("@spec:AC-214 o bloco escuro tem paleta própria, mais escura que a parede e diferente da rocha", () => {
    const dark = stoneOf(artAt("D").nodes)!;
    const wall = stoneOf(artAt("#").nodes)!;
    const rock = stoneOf(artAt("X").nodes)!;
    expect(artAt("D").props.kind).toBe("dark");
    expect(dark["data-top"]).not.toBe(wall["data-top"]);
    expect(dark["data-top"]).not.toBe(rock["data-top"]);
    expect(dark["data-ink"]).not.toBe(rock["data-ink"]);
    expect(lum(String(dark["data-top"]))).toBeLessThan(lum(String(wall["data-top"])));
  });

  it("@spec:AC-218 o minério é pedra com veios metálicos, diferente da parede da zona", () => {
    for (const [x, plain] of [[10, "#"], [80, "D"]] as const) {
      const ore = artAt("i", x);
      const base = artAt(plain, x);
      expect(ore.props.kind).toBe("ore");
      expect(find(ore.nodes, "ore-veins")).toBeDefined();
      expect(find(base.nodes, "ore-veins")).toBeUndefined();
      expect(stoneOf(ore.nodes)!["data-top"]).toBe(stoneOf(base.nodes)!["data-top"]);
    }
  });

  it("@spec:AC-222 a mineradora é uma máquina com broca, diferente de parede, rocha e minério", () => {
    const miner = artAt("M");
    expect(miner.props.kind).toBe("miner");
    expect(find(miner.nodes, "miner")).toBeDefined();
    expect(find(miner.nodes, "drill")).toBeDefined();
    for (const char of ["#", "X", "i"] as const) {
      const other = artAt(char);
      expect(other.props.kind).not.toBe("miner");
      expect(find(other.nodes, "miner")).toBeUndefined();
    }
  });
});
