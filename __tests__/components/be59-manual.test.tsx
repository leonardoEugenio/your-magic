import { act, fireEvent, render, screen } from "@testing-library/react";
import { GameManual } from "@/app/components/menu/game-manual";
import { TUTORIAL_PAGES } from "@/app/lib/tutorial/pages";
import { DEFAULT_STEP_MS, lines } from "@/app/lib/tutorial/script";

const steps = TUTORIAL_PAGES[0].scene.steps;
// O balão do jogo: o texto do passo, quebrado em linhas.
const balloon = () => document.querySelector('[data-hud="tutorial"]')?.textContent;
const textOfStep = (say: string) => lines(say).replaceAll("\n", "");

describe("be59: manual animado", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-548 o balão avança sozinho, pausa e anda pelos botões", () => {
    render(<GameManual />);
    expect(balloon()).toBe(textOfStep(steps[0].say));
    act(() => jest.advanceTimersByTime(DEFAULT_STEP_MS));
    expect(balloon()).toBe(textOfStep(steps[1].say));
    fireEvent.click(screen.getByRole("button", { name: "Pausar" }));
    act(() => jest.advanceTimersByTime(DEFAULT_STEP_MS * 3));
    expect(balloon()).toBe(textOfStep(steps[1].say));
    fireEvent.click(screen.getByRole("button", { name: "Próximo passo" }));
    expect(balloon()).toBe(textOfStep(steps[2].say));
    fireEvent.click(screen.getByRole("button", { name: "Passo anterior" }));
    expect(balloon()).toBe(textOfStep(steps[1].say));
  });

  it("@spec:AC-548 nas cenas só aparece o balão do tutorial, sem o convite de ação do jogo", () => {
    render(<GameManual />);
    fireEvent.click(screen.getByRole("button", { name: /Loja/ }));
    fireEvent.click(screen.getByRole("button", { name: "Próximo passo" }));
    act(() => jest.advanceTimersByTime(1000));
    expect([...document.querySelectorAll("[data-hud]")].map((node) => node.getAttribute("data-hud"))).toEqual(["tutorial"]);
  });

  it("@spec:AC-547 cada página do manual abre a sua cena, e a última mostra as teclas", () => {
    const { container } = render(<GameManual />);
    TUTORIAL_PAGES.forEach((page) => {
      expect(screen.getByRole("heading", { level: 3 }).textContent).toBe(page.title);
      expect(balloon()).toBe(textOfStep(page.scene.steps[0].say));
      expect(container.querySelector("[data-tutorial-stage]")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Próxima ›" }));
    });
    expect(screen.getByText("Clique direito")).toBeTruthy();
  });
});
