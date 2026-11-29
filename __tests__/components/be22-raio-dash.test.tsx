import { readFileSync } from "node:fs";
import { act, render } from "@testing-library/react";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import sheet from "@/public/sprites/efeitos/raio-dash.json";
import type { SpriteState } from "@/app/types/cave";

const BASE: SpriteState = { username: "robin", team: "vermelho", facing: "right", weapon: "Espada", weaponType: "corpo_a_corpo", steps: 0, punches: 0, forges: 0, health: 100, dashes: 0 };

describe("be22 — o dash parece um raio reto e mágico", () => {
  it("@spec:AC-255 raio que nasce afilado do boneco, semitransparente e ondulando, com relâmpago por célula, 8+ faíscas e estouro no começo, e some em ~300 ms", () => {
    jest.useFakeTimers();
    expect(readFileSync("public/sprites/efeitos/raio-dash.png").subarray(1, 4).toString()).toBe("PNG");
    expect(sheet.animations.raio.length).toBeGreaterThanOrEqual(2);
    expect(sheet.animations.faisca.length).toBeGreaterThanOrEqual(2);
    expect(sheet.animations.arco.length).toBeGreaterThanOrEqual(2);
    expect(sheet.animations.estouro.length).toBeGreaterThanOrEqual(2);
    expect(sheet.animations.ponta.length).toBeGreaterThanOrEqual(2);
    expect(sheet.animations.escudo.length).toBeGreaterThanOrEqual(2);

    const { container, rerender } = render(<PlayerSprite sprite={BASE} at={{ x: 3, y: 3 }} />);
    expect(container.querySelector('[data-part="dash-raio"]')).toBeNull();

    // Dash na diagonal (45°) de (3,3) até (6,6).
    rerender(<PlayerSprite sprite={{ ...BASE, dashes: 1, dashAngle: 45, dashFrom: { x: 3, y: 3 } }} at={{ x: 6, y: 6 }} />);
    const raio = container.querySelector('[data-part="dash-raio"]') as HTMLElement;
    expect(raio).toBeInTheDocument();
    expect(Number(raio.dataset.length)).toBeCloseTo(Math.hypot(3, 3));
    // Aponta para trás, para onde o dash começou.
    expect(raio.style.transform).toContain("rotate(225deg)");
    const beam = container.querySelector('[data-part="dash-raio-beam"]') as HTMLElement;
    expect(beam.style.backgroundImage).toContain("/sprites/efeitos/raio-dash.png");
    // 1 célula de altura.
    expect(raio.style.height).toBe("calc(var(--cell) * 1)");
    // Um pedaço (com relâmpago) por célula do caminho (≈ 4,24 células → 5): a
    // ponta afilada no boneco, o corpo no meio e a ponta espelhada no fim.
    const segments = [...container.querySelectorAll<HTMLElement>('[data-part="dash-segment"]')];
    expect(segments.map((segment) => segment.dataset.piece)).toEqual(["ponta", "raio", "raio", "raio", "ponta-fim"]);
    expect(container.querySelectorAll('[data-part="dash-arc"]')).toHaveLength(5);
    // A onda corre: cada pedaço ondula com um atraso diferente.
    expect(new Set(segments.map((segment) => segment.style.animationDelay)).size).toBe(5);
    segments.forEach((segment) => expect(segment).toHaveClass("dash-onda"));
    // Semicírculo de 2,6 células em volta do boneco, com o relâmpago da folha.
    const shield = container.querySelector('[data-part="dash-semicircle"]') as HTMLElement;
    expect(shield).toHaveClass("dash-escudo");
    expect(shield.style.width).toBe("calc(var(--cell) * 2.6)");
    expect(shield.style.backgroundImage).toContain("/sprites/efeitos/raio-dash.png");
    // Estouro no começo do dash; nada quadrado no boneco.
    expect(container.querySelector('[data-part="dash-burst-tail"]')).toBeInTheDocument();
    expect(container.querySelector('[data-part="dash-burst-head"]')).toBeNull();
    const particles = container.querySelectorAll('[data-part="dash-particle"]');
    expect(particles.length).toBeGreaterThanOrEqual(8);
    expect((particles[0] as HTMLElement).style.backgroundImage).toContain("/sprites/efeitos/raio-dash.png");

    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.dash-raio\s*{[^}]*animation:[^;]*300ms/);
    expect(css).toMatch(/\.dash-faisca\s*{[^}]*animation:[^;]*300ms/);
    expect(css).toMatch(/\.dash-raio,[^{]*{[^}]*image-rendering:\s*pixelated/);
    expect(css).toMatch(/\.dash-estouro\s*{[^}]*animation:[^;]*300ms/);
    // O semicírculo some junto com a cauda (o mesmo sumiço de 300 ms dos relâmpagos).
    const fadeOf = (cls: string) => css.match(new RegExp(`\\.${cls}\\s*{[^}]*animation:([^;]*)`))?.[1].split(",")[1]?.trim();
    expect(fadeOf("dash-escudo")).toBe(fadeOf("dash-arco"));
    expect(fadeOf("dash-escudo")).toContain("300ms");
    // Ondulação contínua e corpo semitransparente.
    expect(css).toMatch(/\.dash-onda\s*{[^}]*animation:\s*dash-onda[^;]*infinite/);
    expect(css).toMatch(/@keyframes dash-corpo-fade\s*{[^}]*opacity:\s*0\.7/);

    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(container.querySelector('[data-part="dash-raio"]')).toBeNull();
    jest.useRealTimers();
  });
});
