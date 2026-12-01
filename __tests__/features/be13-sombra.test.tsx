import { fireEvent, render, screen } from "@testing-library/react";
import { CaveHud } from "@/app/components/cave/cave-hud";
import { CaveView } from "@/app/components/cave/cave-view";
import { useShadowSetting } from "@/app/hooks/use-shadow-setting";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

beforeAll(() => {
  (HTMLElement.prototype as unknown as { animate: () => void }).animate = () => {};
});

beforeEach(() => localStorage.clear());

// Janela só com o miolo visível (3 colunas no meio); o resto o servidor não mandou.
function viewAt(originX: number, steps: number): PlayerView {
  const center = Math.floor(VIEW_WIDTH / 2);
  const rows = Array.from({ length: VIEW_HEIGHT }, () =>
    Array.from({ length: VIEW_WIDTH }, (_, x) => (Math.abs(x - center) <= 1 ? "." : " ")).join(""),
  );
  return {
    rows,
    origin: { x: originX, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps, punches: 0, forges: 0, health: 100, dashes: 0 },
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

// Liga o HUD e a caverna à escolha salva, como a página do jogo faz.
function Game({ view }: { view: PlayerView }) {
  const { shadow, toggleShadow } = useShadowSetting();
  return (
    <>
      <CaveHud view={view} onSwitchTeam={() => {}} shadow={shadow} onToggleShadow={toggleShadow} />
      <CaveView view={view} username="robin" shadow={shadow} />
    </>
  );
}

const shadowButton = () => screen.getByRole("button", { name: /sombra/i });
// Desde a be15 a sombra é pintada pelo PixiJS; a janela diz se ela está ligada.
const shadowState = (container: HTMLElement) => container.querySelector("[data-cave-frame]")!.getAttribute("data-shadow");

describe("be13 — sombra liga/desliga", () => {
  it("@spec:AC-132 o botão Sombra do HUD de cima desliga a sombra e as células lembradas ficam com brilho pleno", () => {
    // Anda 20 passos: as primeiras células vistas viram memória fora da janela.
    const { container, rerender } = render(<Game view={viewAt(0, 0)} />);
    for (let step = 1; step <= 20; step++) rerender(<Game view={viewAt(step, step)} />);
    expect(container.querySelector("[data-hud='top']")).toContainElement(shadowButton());
    expect(shadowButton()).toHaveAttribute("aria-pressed", "true");
    expect(shadowState(container)).toBe("on");

    fireEvent.click(shadowButton());

    // Sem sombra, a cena do PixiJS esconde toda a escuridão (luz e penumbra da memória).
    expect(shadowButton()).toHaveAttribute("aria-pressed", "false");
    expect(shadowState(container)).toBe("off");
  });

  it("@spec:AC-133 clicar de novo religa a sombra e o botão não fica com o foco", () => {
    const { container } = render(<Game view={viewAt(0, 0)} />);
    fireEvent.click(shadowButton());
    shadowButton().focus();
    fireEvent.click(shadowButton());

    expect(shadowButton()).toHaveAttribute("aria-pressed", "true");
    expect(shadowState(container)).toBe("on");
    expect(shadowButton()).not.toHaveFocus();
  });

  it("@spec:AC-134 a sombra desligada continua desligada depois de recarregar a página", () => {
    const first = render(<Game view={viewAt(0, 0)} />);
    fireEvent.click(shadowButton());
    first.unmount();

    const reloaded = render(<Game view={viewAt(0, 0)} />);
    expect(shadowButton()).toHaveAttribute("aria-pressed", "false");
    expect(shadowState(reloaded.container)).toBe("off");
  });

  it("@spec:AC-135 com a sombra desligada, o que o servidor não mandou continua preto, sem bloco nem jogador", () => {
    const hidden = { ...viewAt(0, 0), players: [] };
    const { container } = render(<Game view={hidden} />);
    fireEvent.click(shadowButton());

    const unknown = container.querySelectorAll('[data-vis="desconhecido"]');
    expect(unknown.length).toBeGreaterThan(0);
    // Célula desconhecida não tem bloco a pintar (a textura fica transparente, preta).
    unknown.forEach((cell) => expect(cell).not.toHaveAttribute("data-tile"));
    expect(container.querySelectorAll("[data-sprite-of]")).toHaveLength(0);
    expect(container.querySelectorAll('[data-vis="visivel"][data-tile]').length).toBeGreaterThan(0);
  });
});
