import { render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { EMPTY_EXPLORED, rememberView, type Explored } from "@/app/lib/explored";
import { createMapChunks } from "@/app/lib/map-chunks";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView, type VisiblePlayer } from "@/app/types/cave";

// Desde a be15 a caverna é pintada pelo PixiJS numa textura do mapa: "desenhar
// um bloco" é pintar a célula nessa textura. Conta as células pintadas.
function counter() {
  let painted = 0;
  const ctx = {
    fillStyle: "",
    globalAlpha: 1,
    fillRect: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    closePath: () => {},
    fill: () => {},
    clearRect: () => {
      painted += 1;
    },
  };
  const chunks = createMapChunks(() => ({ ctx }));
  return { chunks, painted: () => painted, reset: () => (painted = 0) };
}

function viewAt(originX: number, originY: number, steps: number, players: VisiblePlayer[] = []): PlayerView {
  // Caverna com paredes espalhadas, para as bordas dependerem dos vizinhos.
  const rows = Array.from({ length: VIEW_HEIGHT }, (_, y) =>
    Array.from({ length: VIEW_WIDTH }, (_, x) => ((originX + x) * 7 + (originY + y) * 3) % 5 === 0 ? "#" : ".").join(""),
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

// Anda 30 passos para a direita: mais de 400 células lembradas.
function explore() {
  const paint = counter();
  let explored: Explored = EMPTY_EXPLORED;
  let last = viewAt(0, 0, 0);
  for (let step = 0; step <= 30; step++) {
    last = viewAt(step, 0, step);
    explored = rememberView(explored, last);
    paint.chunks.sync(last, explored, step === 0);
  }
  expect(explored.size).toBeGreaterThan(400);
  paint.reset();
  return { paint, explored, last };
}

describe("be13 — caverna redesenha só o que mudou (com o PixiJS da be15)", () => {
  it("@spec:AC-129 mexer a mira 20 vezes não redesenha nenhum bloco, só o ângulo da mira muda", () => {
    const { paint, explored, last } = explore();
    const { rerender, container } = render(<CaveView view={last} username="robin" aimAngle={0} />);
    const grid = container.querySelector('[role="grid"]')!.innerHTML;
    for (let angle = 1; angle <= 20; angle++) rerender(<CaveView view={last} username="robin" aimAngle={angle} />);
    // A mira não muda a view: a textura do mapa não é pintada, e a grade não muda.
    paint.chunks.sync(last, explored);
    expect(paint.painted()).toBe(0);
    expect(container.querySelector('[role="grid"]')!.innerHTML).toBe(grid);
    // Sem indicador desenhado (69329b7): o quadro só guarda o ângulo novo.
    expect(container.querySelector("[data-cave-frame]")).toHaveAttribute("data-aim-angle", "20");
  });

  it("@spec:AC-130 um passo desenha no máximo 100 blocos, não os que continuam na tela", () => {
    const { paint, explored, last } = explore();
    const next = viewAt(last.origin.x + 1, last.origin.y, last.self.steps + 1);
    paint.chunks.sync(next, rememberView(explored, next));
    expect(paint.painted()).toBeGreaterThan(0);
    expect(paint.painted()).toBeLessThanOrEqual(100);
  });

  it("@spec:AC-131 outro jogador andando não redesenha nenhum bloco", () => {
    const { paint, explored, last } = explore();
    paint.chunks.sync({ ...last, players: [other] }, explored);
    paint.chunks.sync({ ...last, players: [{ ...other, x: 4 }] }, explored);
    expect(paint.painted()).toBe(0);
  });
});
