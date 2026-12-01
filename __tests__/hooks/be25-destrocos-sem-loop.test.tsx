import { act, render, renderHook } from "@testing-library/react";
import { createRef } from "react";
import { CameraLayer } from "@/app/components/cave/camera-layer";
import { DEBRIS_MS, useCaveMotion } from "@/app/hooks/use-cave-motion";
import type { PlayerView } from "@/app/types/cave";

// Um corredor de uma linha visto por uma janela de 5 células que começa em `ox`.
// Só o que o hook e a camada leem: linhas, origem, jogadores e tiros.
function view(world: string, ox: number) {
  const rows = [world.slice(ox, ox + 5)];
  return { rows, origin: { x: ox, y: 0 }, players: [], projectiles: [] } as unknown as PlayerView;
}

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("be25 — destroços tocam uma vez e somem", () => {
  it("@spec:AC-275 andar logo depois de quebrar não prende os destroços", () => {
    const { result, rerender } = renderHook(({ v }) => useCaveMotion(v), { initialProps: { v: view("#.........", 0) } });
    rerender({ v: view("..........", 0) });
    expect(result.current.breaking).toHaveLength(1);

    // Um passo a cada 100 ms, sem parar.
    for (let step = 1; step <= 4; step++) {
      wait(100);
      rerender({ v: view("..........", step) });
    }
    expect(result.current.breaking).toHaveLength(1);
    wait(DEBRIS_MS - 400);
    rerender({ v: view("..........", 5) });
    expect(result.current.breaking).toEqual([]);
  });

  it("@spec:AC-276 quebrar outro bloco não estica a vida dos destroços anteriores", () => {
    const { result, rerender } = renderHook(({ v }) => useCaveMotion(v), { initialProps: { v: view("##........", 0) } });
    rerender({ v: view(".#........", 0) });
    wait(300);
    rerender({ v: view("..........", 0) });
    expect(result.current.breaking.map((cell) => cell.x)).toEqual([0, 1]);

    wait(DEBRIS_MS - 300);
    expect(result.current.breaking.map((cell) => cell.x)).toEqual([1]);
    wait(300);
    expect(result.current.breaking).toEqual([]);
  });

  it("@spec:AC-277 os destroços ficam presos ao lugar do mapa enquanto o jogador anda", () => {
    function Scene({ v }: { v: PlayerView }) {
      const { breaking } = useCaveMotion(v);
      return <CameraLayer layerRef={createRef()} view={v} username="eu" breaking={breaking} />;
    }
    const { container, rerender } = render(<Scene v={view("..#.......", 0)} />);
    rerender(<Scene v={view("..........", 0)} />);
    const debris = container.querySelector('[data-debris-at="2,0"]');
    expect(debris).not.toBeNull();

    rerender(<Scene v={view("..........", 1)} />);
    wait(100);
    rerender(<Scene v={view("..........", 2)} />);
    // O mesmo elemento, no mesmo ponto do mapa: a animação não recomeça.
    expect(container.querySelector('[data-debris-at="2,0"]')).toBe(debris);
    expect(debris!.isConnected).toBe(true);
  });
});
