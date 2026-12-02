import { act, render, screen } from "@testing-library/react";
import { GameAlert } from "@/app/components/cave/game-alert";
import { HelpHints } from "@/app/components/cave/help-hints";
import { GRACE_ALERT_TEXT, MinerGraceAlert } from "@/app/components/cave/miner-grace-alert";
import { drawRing, ringAlpha } from "@/app/lib/miner-scene";
import type { PlayerView } from "@/app/types/cave";

// be51: a tela do evento da mineradora — o círculo, os avisos, o contador e o balão do F.

const base = { team: "vermelho", origin: { x: 10, y: 10 }, players: [], houses: [] } as unknown as PlayerView;
const view = (extra: Partial<PlayerView>) => ({ ...base, ...extra }) as PlayerView;

// Um Graphics de mentira que anota cada círculo e cada estilo.
function fakeGraphics() {
  const calls: { shape: string; args: number[]; style?: object }[] = [];
  const g = {
    calls,
    clear: () => g,
    circle: (x: number, y: number, r: number) => (calls.push({ shape: "circle", args: [x, y, r] }), g),
    poly: (points: number[]) => (calls.push({ shape: "poly", args: points }), g),
    fill: (style: object) => ((calls[calls.length - 1].style = { ...calls[calls.length - 1].style, fill: style }), g),
    stroke: (style: object) => ((calls[calls.length - 1].style = { ...calls[calls.length - 1].style, stroke: style }), g),
  };
  return g;
}

describe("be51 — tela do evento da mineradora", () => {
  it("@spec:AC-496 a tela desenha o círculo em azul brilhante, do raio da view, e pisca durante o prazo", () => {
    const g = fakeGraphics();
    drawRing(g, 64);
    const circles = g.calls.filter((call) => call.shape === "circle");
    expect(circles.every((call) => call.args[2] === 64)).toBe(true);
    expect(circles.some((call) => (call.style as { stroke?: { color: number } }).stroke?.color === 0x38bdf8)).toBe(true);
    expect(g.calls.filter((call) => call.shape === "poly")).toHaveLength(4);
    expect(ringAlpha(0, true)).toBe(1);
    expect(ringAlpha(250, true)).toBe(0.35);
    expect(ringAlpha(1000, false)).toBeGreaterThanOrEqual(0.5);
  });

  it("@spec:AC-501 o aviso de ligar explica o evento em palavras simples", () => {
    render(<GameAlert code="MINER_ON_OWN" team="vermelho" onClose={() => {}} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Evento da mineradora");
    expect(alert).toHaveTextContent("Fique 30 segundos no círculo azul. No fim, ganhe 100 de industrial e 200 materiais!");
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

  it("@spec:AC-503 o balão do F diz quanto tempo ficar e o que se ganha", () => {
    render(<HelpHints view={view({ batteryDock: { x: 60, y: 5 } })} />);
    const lines = Array.from(screen.getByRole("status").querySelectorAll("span, p, div"))
      .filter((el) => el.children.length === 0 && el.textContent)
      .map((el) => el.textContent);
    expect(screen.getByRole("status").textContent).toBe("F: ligar a mineradoraPermaneça na área por 30 segundos e receba:100 Matéria industrial200 de matéria");
    expect(lines).toEqual(expect.arrayContaining(["Permaneça na área por 30 segundos e receba:", "100 Matéria industrial", "200 de matéria"]));
  });
});
