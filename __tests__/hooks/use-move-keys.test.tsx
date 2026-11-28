import { act, render } from "@testing-library/react";
import { useMoveKeys, type CaveControls } from "@/app/hooks/use-move-keys";
import type { Direction } from "@/app/types/cave";

// Como a página: a cada redesenho, passa funções NOVAS ao hook (onOpenShop é uma arrow inline).
function Keys({ onMove, tick }: { onMove: (direction: Direction) => void; tick: number }) {
  const controls: CaveControls = {
    onMove: (direction) => onMove(direction),
    onAttack: () => {},
    onSelectSlot: () => {},
    onCycleSlot: () => {},
    onOpenShop: () => {},
  };
  useMoveKeys(true, controls);
  return <span data-tick={tick} />;
}

describe("useMoveKeys (be15)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-157 segurar a tecla continua andando mesmo com a tela redesenhando a cada view", () => {
    const onMove = jest.fn();
    const { rerender } = render(<Keys onMove={onMove} tick={0} />);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "d" }));
    });

    // 1 segundo segurando, com uma view (redesenho) chegando a cada 100 ms.
    for (let tick = 1; tick <= 10; tick++) {
      act(() => {
        rerender(<Keys onMove={onMove} tick={tick} />);
        jest.advanceTimersByTime(100);
      });
    }

    // O hook reenvia a intenção a cada 50 ms: ~20 pedidos em 1 s, bem acima
    // dos 10 passos por segundo que o servidor aceita.
    expect(onMove.mock.calls.length).toBeGreaterThanOrEqual(10);
    expect(onMove.mock.calls.every(([direction]) => direction === "right")).toBe(true);

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "d" }));
    });
    const afterRelease = onMove.mock.calls.length;
    act(() => {
      jest.advanceTimersByTime(500);
    });
    expect(onMove.mock.calls.length).toBe(afterRelease);
  });
});
