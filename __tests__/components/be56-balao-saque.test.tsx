import { act, render, screen } from "@testing-library/react";
import { LootHint } from "@/app/components/cave/loot-hint";

// be56: o balão da contagem do saque fica parado; só o número muda (T-205).

const at = { x: 4, y: 3 };

describe("be56 balão da contagem do saque", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-537 com telas novas do servidor, o balão é o mesmo e só os segundos mudam", () => {
    const { rerender } = render(<LootHint hint={{ at, remainingMs: 3_000 }} />);
    const balloon = screen.getByRole("status");
    const animated = balloon.querySelector(".help-pop");

    for (const [remainingMs, seconds] of [[3_000, 3], [2_000, 2], [1_000, 1]]) {
      rerender(<LootHint hint={{ at, remainingMs }} />);
      expect(screen.getByRole("status")).toBe(balloon);
      expect(balloon.querySelector(".help-pop")).toBe(animated);
      expect(balloon.textContent).toBe(`Saqueando…${seconds} s`);
      act(() => jest.advanceTimersByTime(900));
    }
  });
});
