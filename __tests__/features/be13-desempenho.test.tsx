import { render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type VisiblePlayer } from "@/app/types/cave";

// Conta quantos blocos da caverna são desenhados (cada chamada = um bloco renderizado).
const drawn = jest.fn();
jest.mock("@/app/components/cave/cave-tile", () => {
  const actual = jest.requireActual("@/app/components/cave/cave-tile");
  return {
    ...actual,
    CaveTile: (props: { kind: string }) => {
      drawn(props);
      return <svg data-tile={props.kind} />;
    },
  };
});

beforeAll(() => {
  // jsdom não tem Web Animations; o deslize do passo não importa aqui.
  (HTMLElement.prototype as unknown as { animate: () => void }).animate = () => {};
});

beforeEach(() => drawn.mockClear());

function viewAt(originX: number, originY: number, steps: number, players: VisiblePlayer[] = []): PlayerView {
  const rows = Array.from({ length: VIEW_HEIGHT }, (_, y) =>
    Array.from({ length: VIEW_WIDTH }, (_, x) => ((originX + x + originY + y) % 3 === 0 ? "#" : ".")).join(""),
  );
  return {
    rows,
    origin: { x: originX, y: originY },
    players,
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

// Anda 12 passos para a direita e 12 para baixo, explorando em volta da janela.
function explore() {
  const screen = render(<CaveView view={viewAt(0, 0, 0)} username="robin" aimAngle={0} />);
  let last = viewAt(0, 0, 0);
  for (let step = 1; step <= 24; step++) {
    last = step <= 12 ? viewAt(step, 0, step) : viewAt(12, step - 12, step);
    screen.rerender(<CaveView view={last} username="robin" aimAngle={0} />);
  }
  expect(screen.container.querySelectorAll("[data-memory-cell]").length).toBeGreaterThan(400);
  drawn.mockClear();
  return { ...screen, last };
}

const other: VisiblePlayer = {
  username: "ana",
  team: "azul",
  facing: "left",
  weapon: null,
  weaponType: null,
  steps: 0,
  punches: 0,
  forges: 0, health: 100, dashes: 0,
  x: 3,
  y: 3,
};

describe("be13 — caverna redesenha só o que mudou", () => {
  it("@spec:AC-129 mexer a mira 20 vezes não redesenha nenhum bloco, só a mira gira", () => {
    const { rerender, last, container } = explore();
    for (let angle = 1; angle <= 20; angle++) rerender(<CaveView view={last} username="robin" aimAngle={angle} />);
    expect(drawn).not.toHaveBeenCalled();
    expect(container.querySelector("[data-aim-reticle] g")).toHaveAttribute("transform", expect.stringContaining("rotate(20)"));
  });

  it("@spec:AC-130 um passo desenha no máximo 100 blocos, não os que continuam na tela", () => {
    const { rerender, last } = explore();
    rerender(<CaveView view={viewAt(last.origin.x + 1, last.origin.y, last.self.steps + 1)} username="robin" aimAngle={0} />);
    expect(drawn.mock.calls.length).toBeGreaterThan(0);
    expect(drawn.mock.calls.length).toBeLessThanOrEqual(100);
  });

  it("@spec:AC-131 outro jogador andando não redesenha nenhum bloco", () => {
    const { rerender, last } = explore();
    rerender(<CaveView view={{ ...viewAt(last.origin.x, last.origin.y, last.self.steps), players: [other] }} username="robin" aimAngle={0} />);
    rerender(<CaveView view={{ ...viewAt(last.origin.x, last.origin.y, last.self.steps), players: [{ ...other, x: 4 }] }} username="robin" aimAngle={0} />);
    expect(drawn).not.toHaveBeenCalled();
  });
});
