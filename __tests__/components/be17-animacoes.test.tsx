import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type VisibleProjectile } from "@/app/types/cave";

function view(projectiles: VisibleProjectile[], explosions: PlayerView["explosions"] = []): PlayerView {
  return {
    rows: Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH)),
    origin: { x: 0, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: "Pistola", weaponType: "projetil", steps: 0, punches: 0, forges: 0, health: 100, dashes: 0 },
    slots: [],
    slotDetails: [],
    selectedSlot: 0,
    points: 0,
    team: "vermelho",
    arrowAngle: 0,
    projectiles,
    cracks: [],
    explosions,
  };
}

const bullet = (x: number): VisibleProjectile => ({ id: 7, x, y: 7, direction: "right", weaponType: "projetil", weapon: "Pistola" });
const arrow = (x: number): VisibleProjectile => ({ id: 8, x, y: 5, direction: "right", weaponType: "projetil", weapon: "Arco" });

describe("animação do tiro", () => {
  it("@spec:AC-189 a próxima view move o mesmo elemento do projétil, com transição linear", () => {
    const { container, rerender } = render(<CaveView view={view([bullet(10)])} username="robin" />);
    const before = container.querySelector('[data-at="10,7"]');
    expect(before).toHaveClass("projectile-slide");
    rerender(<CaveView view={view([bullet(12)])} username="robin" />);
    expect(container.querySelector('[data-at="12,7"]')).toBe(before);
  });

  // be22 (AC-247): o brilho e o rastro agora vêm desenhados na pixel art da bala e da flecha.
  it("@spec:AC-189 bala e flecha têm cada uma o seu desenho, com rastro na pixel art", () => {
    const { container } = render(<CaveView view={view([bullet(10), arrow(10)])} username="robin" />);
    expect(container.querySelector('[data-sprite="bala"]')).toBeInTheDocument();
    expect(container.querySelector('[data-sprite="flecha"]')).toBeInTheDocument();
  });
});

describe("partículas da explosão", () => {
  it("@spec:AC-205 a explosão de raio 2 solta 40+ partículas de fogo, fumaça e pedra que somem em menos de 1 s", () => {
    const { container } = render(<CaveView view={view([], [{ id: 1, x: 10, y: 7, radius: 2 }])} username="robin" />);
    expect(container.querySelectorAll('[data-part="explosion-particle"]').length).toBeGreaterThanOrEqual(40);
    for (const kind of ["fire", "smoke", "rock"]) {
      expect(container.querySelectorAll(`[data-part="explosion-particle"][data-kind="${kind}"]`).length).toBeGreaterThan(0);
    }
    const css = readFileSync("app/globals.css", "utf-8");
    const durations = [...css.matchAll(/\.explosion-(?:flash|particle|smoke|rock)[^}]*animation: [\w-]+ (\d+)ms/g)].map((m) => Number(m[1]));
    expect(durations).toHaveLength(4);
    expect(Math.max(...durations)).toBeLessThan(1000);
  });
});
