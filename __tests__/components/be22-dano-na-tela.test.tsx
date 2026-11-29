import { readFileSync } from "node:fs";
import { act, render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

function view(health: number): PlayerView {
  return {
    rows: Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH)),
    origin: { x: 0, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps: 0, punches: 0, forges: 0, health, dashes: 0 },
    slots: [],
    slotDetails: [],
    selectedSlot: 0,
    points: 0,
    team: "vermelho",
    arrowAngle: 0,
    projectiles: [],
    cracks: [],
  };
}

const shakeOf = (container: HTMLElement) => container.querySelector("[data-cave-host]")!.className.match(/screen-shake(-again)?/)?.[0];

describe("be22 — levar dano se sente na tela", () => {
  it("@spec:AC-259 vida caiu: a tela treme e os cantos ficam vermelhos por ~400 ms; dano novo recomeça; vida subindo não dispara", () => {
    jest.useFakeTimers();
    const { container, rerender } = render(<CaveView view={view(100)} username="robin" />);
    expect(container.querySelector("[data-hurt]")).toBeNull();
    expect(shakeOf(container)).toBeUndefined();

    rerender(<CaveView view={view(90)} username="robin" />);
    const first = container.querySelector("[data-hurt]");
    expect(first).toHaveClass("hurt-vignette");
    const firstShake = shakeOf(container);
    expect(firstShake).toBeDefined();
    expect(container.querySelector("[data-cave-frame]")).toHaveAttribute("data-shake", "true");

    // Dano novo durante o efeito: recomeça (elemento novo e animação com o outro nome).
    act(() => {
      jest.advanceTimersByTime(200);
    });
    rerender(<CaveView view={view(80)} username="robin" />);
    expect(container.querySelector("[data-hurt]")).not.toBe(first);
    expect(shakeOf(container)).not.toBe(firstShake);
    act(() => {
      jest.advanceTimersByTime(399);
    });
    expect(container.querySelector("[data-hurt]")).not.toBeNull();
    act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(container.querySelector("[data-hurt]")).toBeNull();
    expect(shakeOf(container)).toBeUndefined();

    // Renascer (vida sobe) não dispara.
    rerender(<CaveView view={view(100)} username="robin" />);
    expect(container.querySelector("[data-hurt]")).toBeNull();

    const css = readFileSync("app/globals.css", "utf8");
    expect(css).toMatch(/\.hurt-vignette\s*{[^}]*radial-gradient[^}]*animation:\s*hurt-vignette 400ms/);
    jest.useRealTimers();
  });
});
