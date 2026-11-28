import { cellKey, EMPTY_EXPLORED, rememberView } from "@/app/lib/explored";
import type { PlayerView } from "@/app/types/cave";

function view(origin: { x: number; y: number }, rows: string[]): PlayerView {
  return { rows, origin } as PlayerView;
}

describe("área explorada", () => {
  it("@spec:AC-099 lembra as células vistas pela posição no mapa e esquece o que nunca viu", () => {
    const first = rememberView(EMPTY_EXPLORED, view({ x: 10, y: 20 }, ["#. ", " .r"]));
    expect(first.get(cellKey(10, 20))).toBe("#");
    expect(first.get(cellKey(11, 20))).toBe(".");
    expect(first.get(cellKey(12, 21))).toBe("r");
    expect(first.has(cellKey(12, 20))).toBe(false);
    expect(first.has(cellKey(10, 21))).toBe(false);
  });

  it("@spec:AC-099 o que sai da visão continua lembrado, e é atualizado quando volta a ser visto", () => {
    const first = rememberView(EMPTY_EXPLORED, view({ x: 0, y: 0 }, ["#."]));
    // Andou: a parede (0,0) não está mais à vista, mas segue na memória.
    const second = rememberView(first, view({ x: 1, y: 0 }, [" ."]));
    expect(second.get(cellKey(0, 0))).toBe("#");
    // Voltou e a parede tinha sido quebrada: a memória troca para caminho.
    const third = rememberView(second, view({ x: 0, y: 0 }, [".."]));
    expect(third.get(cellKey(0, 0))).toBe(".");
    // A memória anterior não é alterada (cada view gera uma nova).
    expect(first.get(cellKey(0, 0))).toBe("#");
  });
});
