import { renderHook } from "@testing-library/react";
import { useHitSound } from "@/app/hooks/use-hit-sound";
import { playHitSound } from "@/app/lib/alarm-sound";

jest.mock("@/app/lib/alarm-sound", () => ({ playHitSound: jest.fn() }));

describe("be22 — a tela toca o som de acerto", () => {
  it("@spec:AC-258 toca uma vez quando o contador sobe; a primeira view e views iguais não tocam", () => {
    const play = playHitSound as jest.Mock;
    const { rerender } = renderHook(({ hits }) => useHitSound(hits), { initialProps: { hits: 4 } });
    expect(play).not.toHaveBeenCalled();
    rerender({ hits: 4 });
    expect(play).not.toHaveBeenCalled();
    rerender({ hits: 5 });
    expect(play).toHaveBeenCalledTimes(1);
    rerender({ hits: 5 });
    expect(play).toHaveBeenCalledTimes(1);
    rerender({ hits: 6 });
    expect(play).toHaveBeenCalledTimes(2);
  });
});
