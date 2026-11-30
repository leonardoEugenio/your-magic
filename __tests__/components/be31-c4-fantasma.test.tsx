import { render } from "@testing-library/react";
import { createRef } from "react";
import { CameraLayer } from "@/app/components/cave/camera-layer";
import type { PlayerView } from "@/app/types/cave";

function viewWith(origin: { x: number; y: number }, charges: { x: number; y: number }[]): PlayerView {
  return { origin, players: [], projectiles: [], explosions: [], charges } as unknown as PlayerView;
}

function layer(view: PlayerView) {
  return <CameraLayer layerRef={createRef()} view={view} username="robin" breaking={[]} />;
}

describe("be31 — C4 fantasma na tela", () => {
  it("@spec:AC-317 depois de andar e explodir a célula empilhada, só o C4 que sobrou fica desenhado", () => {
    // Dois C4 na célula (10,10) do mapa e um em (12,10); janela começando em (0,0).
    const { container, rerender } = render(layer(viewWith({ x: 0, y: 0 }, [{ x: 10, y: 10 }, { x: 10, y: 10 }, { x: 12, y: 10 }])));
    // O jogador andou 1 célula para a direita: a janela mudou de lugar.
    rerender(layer(viewWith({ x: 1, y: 0 }, [{ x: 9, y: 10 }, { x: 9, y: 10 }, { x: 11, y: 10 }])));
    // Os dois de (10,10) explodiram; o de (12,10) continua.
    rerender(layer(viewWith({ x: 1, y: 0 }, [{ x: 11, y: 10 }])));
    expect(container.querySelectorAll("[data-c4]")).toHaveLength(1);
    expect(container.querySelector('[data-at="12,10"] [data-c4]')).toBeInTheDocument();
    expect(container.querySelector('[data-at="10,10"]')).not.toBeInTheDocument();
  });
});
