import { act, fireEvent, render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

function emptyView(): PlayerView {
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
    projectiles: [],
    cracks: [],
  };
}

function renderFrame(onAttack: jest.Mock) {
  const { container } = render(<CaveView view={emptyView()} username="robin" aimAngle={0} onAim={() => {}} onAttack={onAttack} />);
  const frame = container.querySelector("[data-cave-frame]")!;
  Object.defineProperty(frame, "getBoundingClientRect", {
    value: () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} }),
  });
  return frame;
}

describe("be17 — segurar o mouse ataca sem parar", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-199 segurando o botão o ataque é pedido de novo e de novo; soltar para", () => {
    const onAttack = jest.fn();
    const frame = renderFrame(onAttack);

    fireEvent.mouseDown(frame, { button: 0, clientX: 200, clientY: 50 });
    expect(onAttack).toHaveBeenCalledTimes(1);
    act(() => jest.advanceTimersByTime(500));
    const whileHeld = onAttack.mock.calls.length;
    expect(whileHeld).toBeGreaterThanOrEqual(5);

    fireEvent.mouseUp(window);
    // O click que fecha o mousedown não ataca de novo.
    fireEvent.click(frame, { clientX: 200, clientY: 50 });
    act(() => jest.advanceTimersByTime(500));
    expect(onAttack).toHaveBeenCalledTimes(whileHeld);
  });

  it("@spec:AC-199 sair da janela (blur) com o botão apertado para os pedidos", () => {
    const onAttack = jest.fn();
    const frame = renderFrame(onAttack);

    fireEvent.mouseDown(frame, { button: 0, clientX: 200, clientY: 50 });
    act(() => jest.advanceTimersByTime(200));
    fireEvent.blur(window);
    const atBlur = onAttack.mock.calls.length;
    act(() => jest.advanceTimersByTime(500));
    expect(onAttack).toHaveBeenCalledTimes(atBlur);
  });

  it("@spec:AC-199 o botão direito não ataca e um clique simples ataca uma vez só", () => {
    const onAttack = jest.fn();
    const frame = renderFrame(onAttack);

    fireEvent.mouseDown(frame, { button: 2, clientX: 200, clientY: 50 });
    act(() => jest.advanceTimersByTime(300));
    expect(onAttack).not.toHaveBeenCalled();

    fireEvent.mouseDown(frame, { button: 0, clientX: 200, clientY: 50 });
    fireEvent.mouseUp(window);
    fireEvent.click(frame, { clientX: 200, clientY: 50 });
    expect(onAttack).toHaveBeenCalledTimes(1);
  });
});
