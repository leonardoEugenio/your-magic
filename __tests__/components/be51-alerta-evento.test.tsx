import { act, render, screen } from "@testing-library/react";
import { GameAlert } from "@/app/components/cave/game-alert";
import { HelpHints } from "@/app/components/cave/help-hints";
import { GRACE_ALERT_TEXT, MinerGraceAlert } from "@/app/components/cave/miner-grace-alert";
import { RING_ART_RADIUS, ringAlpha, ringFrame } from "@/app/lib/miner-scene";
import { TILE_PX } from "@/app/lib/map-chunks";
import { SHEETS } from "@/app/lib/sprites";
import areaExtracao from "@/public/sprites/efeitos/area-extracao.json";
import type { PlayerView } from "@/app/types/cave";

// be51: a tela do evento da mineradora — o círculo, os avisos, o contador e o balão do F.

const base = { team: "vermelho", origin: { x: 10, y: 10 }, players: [], houses: [] } as unknown as PlayerView;
const view = (extra: Partial<PlayerView>) => ({ ...base, ...extra }) as PlayerView;

describe("be51 — tela do evento da mineradora", () => {
  it("@spec:AC-496 a tela desenha o círculo com a pixel art azul do raio do evento, animada, e pisca durante o prazo", () => {
    // A arte: 4 quadros de 144 × 144 com âncora no meio; o anel tem raio de 64 px = 4 células do jogo.
    expect(SHEETS.areaExtracao.url).toBe("/sprites/efeitos/area-extracao.png");
    expect(areaExtracao.animations["area-extracao"]).toHaveLength(4);
    expect(areaExtracao.frames["area-extracao-0"].frame).toMatchObject({ w: 144, h: 144 });
    expect(areaExtracao.frames["area-extracao-0"].anchor).toEqual({ x: 0.5, y: 0.5 });
    expect(RING_ART_RADIUS).toBe(4 * TILE_PX);
    // As faíscas correm a 8 quadros por segundo, em loop.
    expect([0, 125, 250, 375, 500].map(ringFrame)).toEqual(["area-extracao-0", "area-extracao-1", "area-extracao-2", "area-extracao-3", "area-extracao-0"]);
    expect(ringAlpha(0, true)).toBe(1);
    expect(ringAlpha(250, true)).toBe(0.35);
    expect(ringAlpha(1000, false)).toBeGreaterThanOrEqual(0.5);
  });

  it("@spec:AC-501 o aviso de ligar explica o evento em palavras simples", () => {
    render(<GameAlert code="MINER_ON_OWN" team="vermelho" onClose={() => {}} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Evento da mineradora");
    expect(alert).toHaveTextContent("Fique 30 segundos no círculo azul. O prêmio de 60 de industrial e 160 materiais é dividido pelo tempo de cada um no círculo.");
  });

  it("@spec:AC-502 fora do círculo, o alerta mostra o contador para voltar e conta sozinho", () => {
    jest.useFakeTimers();
    const { rerender } = render(<MinerGraceAlert view={view({ minerGrace: { remainingMs: 3000, totalMs: 3000 } })} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("data-hud", "miner-grace");
    expect(alert).toHaveTextContent("00:03");
    expect(alert).toHaveTextContent(GRACE_ALERT_TEXT);
    expect(GRACE_ALERT_TEXT).toBe("Fora do evento! Volte ao círculo ou a missão será perdida!");
    act(() => jest.advanceTimersByTime(1250));
    expect(screen.getByRole("alert")).toHaveTextContent("00:02");
    rerender(<MinerGraceAlert view={view({})} />);
    expect(screen.queryByRole("alert")).toBeNull();
    jest.useRealTimers();
  });

  it("@spec:AC-503 o balão do F diz quanto tempo ficar e o que se ganha, em letra menor", () => {
    render(<HelpHints view={view({ batteryDock: { x: 60, y: 5 } })} />);
    const balloon = screen.getByRole("status");
    expect(balloon.textContent).toBe("F: ligar a mineradoraFique 30 segundos na área e divida pelo tempo:60 Matéria industrial160 de matéria");
    const detail = Array.from(balloon.querySelectorAll("[data-detail]"));
    expect(detail.map((line) => line.textContent)).toEqual(["Fique 30 segundos na área e divida pelo tempo:", "60 Matéria industrial", "160 de matéria"]);
    // A explicação usa letra menor que o convite (text-lg no balão normal).
    expect(detail.every((line) => line.className.includes("text-xs"))).toBe(true);
    expect(balloon.querySelector("[data-line]:not([data-detail])")?.textContent).toBe("F: ligar a mineradora");
  });
});
