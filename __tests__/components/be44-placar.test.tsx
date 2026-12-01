import { act, render, screen } from "@testing-library/react";
import { ScoreBoard } from "@/app/components/cave/score-board";
import { SHEETS } from "@/app/lib/sprites";
import type { PlayerView } from "@/app/types/cave";

const viewWith = (vermelho: number, azul: number, target = 3) =>
  ({ team: "vermelho", score: { vermelho, azul, target } }) as PlayerView;

const icons = (root: Element | null) =>
  Array.from(root?.querySelectorAll("[data-item-icon]") ?? []).map((el) => el.getAttribute("data-item-icon"));

describe("be44 — placar em pixel art", () => {
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-433 desenha o placar com a folha hud/placar e lê o placar pelo leitor de tela", () => {
    render(<ScoreBoard view={viewWith(1, 0)} />);
    const board = screen.getByRole("status", { name: "Placar: Vermelho 1, Azul 0, vence com 3" });

    // Placa de pedra em 3 partes, bandeiras e dígitos, tudo da folha hud/placar.
    expect(icons(board)).toEqual(expect.arrayContaining(["placa-esq", "placa-meio", "placa-dir", "vezes"]));
    expect(icons(board.querySelector('[data-side="vermelho"]'))).toEqual(["bandeira-vermelho", "digito-1"]);
    expect(icons(board.querySelector('[data-side="azul"]'))).toEqual(["digito-0", "bandeira-azul"]);
    board.querySelectorAll<HTMLElement>("[data-item-icon]").forEach((el) => {
      expect(el.style.backgroundImage.replaceAll('"', "")).toBe(`url(${SHEETS.hudPlacar.url})`);
    });
    expect(board).toHaveTextContent("vence com 3");
  });

  it("@spec:AC-433 placar de dois dígitos usa um dígito de pixel art por algarismo", () => {
    render(<ScoreBoard view={viewWith(12, 3, 15)} />);
    const board = screen.getByRole("status", { name: "Placar: Vermelho 12, Azul 3, vence com 15" });
    expect(icons(board.querySelector('[data-side="vermelho"]'))).toEqual(["bandeira-vermelho", "digito-1", "digito-2"]);
  });

  it("@spec:AC-434 o lado azul comemora por 1,2 s quando o azul pontua, e o vermelho não", () => {
    jest.useFakeTimers();
    const { rerender, container } = render(<ScoreBoard view={viewWith(0, 0)} />);
    const side = (team: string) => container.querySelector(`[data-side="${team}"]`)!;

    // A primeira renderização não comemora.
    expect(side("azul")).not.toHaveAttribute("data-scored");
    expect(side("vermelho")).not.toHaveAttribute("data-scored");

    rerender(<ScoreBoard view={viewWith(0, 1)} />);
    expect(side("azul")).toHaveAttribute("data-scored", "azul");
    expect(side("azul")).toHaveClass("score-pop");
    expect(icons(side("azul").querySelector("[data-score-plus]"))).toEqual(["mais", "digito-1"]);
    expect(side("azul").querySelectorAll('[data-item-icon="estrela"]')).toHaveLength(2);
    expect(side("vermelho")).not.toHaveAttribute("data-scored");
    expect(side("vermelho").querySelector("[data-score-plus]")).toBeNull();

    act(() => jest.advanceTimersByTime(1100));
    expect(side("azul")).toHaveAttribute("data-scored", "azul");

    act(() => jest.advanceTimersByTime(100));
    expect(side("azul")).not.toHaveAttribute("data-scored");
    expect(side("azul")).not.toHaveClass("score-pop");
    expect(side("azul").querySelector("[data-score-plus]")).toBeNull();
  });

  it("@spec:AC-434 se o outro time pontua no meio, cada lado termina a comemoração no seu tempo", () => {
    jest.useFakeTimers();
    const { rerender, container } = render(<ScoreBoard view={viewWith(0, 0)} />);
    const side = (team: string) => container.querySelector(`[data-side="${team}"]`)!;

    rerender(<ScoreBoard view={viewWith(0, 1)} />);
    act(() => jest.advanceTimersByTime(600));
    rerender(<ScoreBoard view={viewWith(1, 1)} />);
    expect(side("azul")).toHaveAttribute("data-scored", "azul");
    expect(side("vermelho")).toHaveAttribute("data-scored", "vermelho");

    act(() => jest.advanceTimersByTime(600));
    expect(side("azul")).not.toHaveAttribute("data-scored");
    expect(side("vermelho")).toHaveAttribute("data-scored", "vermelho");

    act(() => jest.advanceTimersByTime(600));
    expect(side("vermelho")).not.toHaveAttribute("data-scored");
  });

  it("@spec:AC-434 placar que volta a zero (nova partida) não comemora", () => {
    jest.useFakeTimers();
    const { rerender, container } = render(<ScoreBoard view={viewWith(2, 1)} />);
    rerender(<ScoreBoard view={viewWith(0, 0)} />);
    expect(container.querySelector("[data-scored]")).toBeNull();
  });
});
