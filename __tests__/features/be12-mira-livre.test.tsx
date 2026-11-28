import { createEvent, fireEvent, render } from "@testing-library/react";
import { CaveView } from "@/app/components/cave/cave-view";
import { parseClientMessage } from "@/app/lib/room-messages";
import { VIEW_HEIGHT, VIEW_WIDTH, type PlayerView } from "@/app/types/cave";

function emptyView(): PlayerView {
  return {
    rows: Array.from({ length: VIEW_HEIGHT }, () => ".".repeat(VIEW_WIDTH)),
    origin: { x: 0, y: 0 },
    players: [],
    self: { username: "robin", team: "vermelho", facing: "right", weapon: null, weaponType: null, steps: 0, punches: 0, forges: 0, health: 100, dashes: 0 },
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

describe("mira livre", () => {
  it("@spec:AC-125 a mira circular acompanha o mouse com um traço de direção", () => {
    const onAim = jest.fn();
    const onAttack = jest.fn();
    const { container } = render(<CaveView view={emptyView()} username="robin" aimAngle={0} onAim={onAim} onAttack={onAttack} />);
    const frame = container.querySelector("[data-cave-frame]")!;
    Object.defineProperty(frame, "getBoundingClientRect", {
      value: () => ({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON() {} }),
    });

    expect(container.querySelector("[data-aim-reticle] circle")).toBeInTheDocument();
    expect(container.querySelector("[data-aim-reticle] line")).toBeInTheDocument();
    const mouseMove = createEvent.mouseMove(frame, { clientX: 200, clientY: 100 });
    Object.defineProperties(mouseMove, { movementX: { value: 10 }, movementY: { value: 5 } });
    fireEvent(frame, mouseMove);
    expect(onAim).toHaveBeenCalledWith(expect.closeTo(26.565, 2));
    fireEvent.click(frame, { clientX: 200, clientY: 100 });
    expect(onAttack).toHaveBeenCalledWith(expect.closeTo(26.565, 2));
  });

  it("@spec:AC-128 o servidor rejeita ângulo ausente, não finito ou fora do intervalo", () => {
    expect(parseClientMessage('{"type":"attack"}')).toBeNull();
    expect(parseClientMessage('{"type":"attack","angle":null}')).toBeNull();
    expect(parseClientMessage('{"type":"attack","angle":1e400}')).toBeNull();
    expect(parseClientMessage('{"type":"attack","angle":181}')).toBeNull();
    expect(parseClientMessage('{"type":"attack","angle":-180}')).toEqual({ type: "attack", angle: -180 });
  });
});
