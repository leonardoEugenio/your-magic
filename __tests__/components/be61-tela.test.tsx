import { act, render, screen } from "@testing-library/react";
import { HelpHints } from "@/app/components/cave/help-hints";
import { PlayerSprite } from "@/app/components/cave/player-sprite";
import { buildingSpot, repair } from "@/app/game/base-buildings";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import { stepCave } from "@/app/game/step-cave";
import { buildView } from "@/app/game/vision";
import { buildStep } from "@/app/hooks/use-tutorial-arena";
import { createActors } from "@/app/lib/actor-scene";
import { fKeyAction } from "@/app/lib/f-key";
import { TILE_PX } from "@/app/lib/map-chunks";
import { createStations } from "@/app/lib/station-scene";
import { structureArt } from "@/app/lib/structure-art";
import { base } from "@/app/lib/tutorial/scenes-base";
import { createWorld, HOMES, type World } from "@/app/lib/tutorial/world";
import type { BaseBuildingId } from "@/app/types/base-building";
import type { Team } from "@/app/types/room";
// be61 na tela: os balões de conserto, a estação no chão e o "+5" de quem se cura. A view vem do motor de
// verdade (a mesma que o servidor manda).

// O boneco "eu" colado na construção da casa vermelha, dentro do cômodo.
function besideBuilding(building: BaseBuildingId, team: Team = "vermelho") {
  const world = createWorld(HOMES.vermelho);
  const me = world.place("eu", team, 0, 0);
  const spot = buildingSpot(world.cave.houses.find((house) => house.team === "vermelho")!, building);
  const at = { x: spot.x, y: spot.y + (building === "armazem" ? 1 : -1) };
  Object.assign(me, { position: at, exact: { ...at }, points: 0, industrial: 0 });
  return { world, me, spot };
}

const viewOf = (world: World) => buildView(world.cave, "eu", 0);
const balloonLines = () => [...screen.getByRole("status").querySelectorAll("[data-line]")].map((line) => line.textContent);
const balloonIcons = () => [...screen.getByRole("status").querySelectorAll("[data-detail] [data-item-icon]")].map((icon) => icon.getAttribute("data-item-icon"));
// Um PIXI de mentira: os sprites só guardam o que a cena põe neles (a textura é o nome do quadro).
class FakeNode {
  children: FakeNode[] = [];
  texture: string | null = null;
  visible = true;
  anchor = { set: () => {} }; scale = { set: () => {} };
  position = { x: 0, y: 0, set: (x: number, y: number) => Object.assign(this.position, { x, y }) };
  addChild = (...children: FakeNode[]) => this.children.push(...children);
  ellipse = () => this; rect = () => this; fill = () => this;
}
const PIXI = { Sprite: FakeNode, Container: FakeNode, Graphics: FakeNode } as unknown as Parameters<typeof createActors>[0];
const frames = ((_sheet: unknown, name: string) => name) as unknown as Parameters<typeof createActors>[2];
const asLayer = (node: FakeNode) => node as unknown as Parameters<typeof createActors>[1];
const textures = (node: FakeNode): string[] => [...(node.visible && node.texture ? [node.texture] : []), ...node.children.flatMap(textures)];
const healNumbers = (container: HTMLElement) => [...container.querySelectorAll("[data-heal-number]")].map((node) => node.textContent);

describe("be61 — balões de conserto", () => {
  it("@spec:AC-558 perto do armazém quebrado, o balão em cima dele diz só o que falta, e o F vai para o servidor", () => {
    const { world, me, spot } = besideBuilding("armazem");
    const { rerender } = render(<HelpHints view={viewOf(world)} />);
    const balloon = screen.getByRole("status");
    expect(balloon).toHaveAttribute("data-hud", "repair-hint");
    expect(balloon).toHaveAttribute("data-at", `${spot.x},${spot.y}`);
    expect(balloonLines()).toEqual(["F: Para consertar o Armazém", "60materiais"]);
    expect(balloonIcons()).toEqual(["material"]);
    expect(balloon.querySelector("[data-key='F']")).not.toBeNull();
    expect(fKeyAction(viewOf(world))).toBe("server");

    repair(world.cave, Object.assign(me, { points: 25 }));
    rerender(<HelpHints view={viewOf(world)} />);
    expect(balloonLines()).toEqual(["F: Para consertar o Armazém", "35materiais"]);
  });

  it("@spec:AC-558 fora do alcance ou sendo do outro time, não há convite", () => {
    const { rerender } = render(<HelpHints view={viewOf(besideBuilding("armazem", "azul").world)} />);
    expect(screen.queryByRole("status")).toBeNull();

    const far = besideBuilding("armazem");
    Object.assign(far.me, { position: far.world.at(20, 0), exact: far.world.at(20, 0) });
    rerender(<HelpHints view={viewOf(far.world)} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("@spec:AC-561 perto da estação quebrada, o balão pede materiais e industriais, só o que falta", () => {
    const { world, me, spot } = besideBuilding("estacao_cura");
    const { rerender } = render(<HelpHints view={viewOf(world)} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-at", `${spot.x},${spot.y}`);
    expect(balloonLines()).toEqual(["F: Para consertar a Estação de Cura", "50materiais20industriais"]);
    expect(balloonIcons()).toEqual(["material", "industrial"]);
    expect(fKeyAction(viewOf(world))).toBe("server");

    repair(world.cave, Object.assign(me, { points: 50 }));
    rerender(<HelpHints view={viewOf(world)} />);
    expect(balloonLines()).toEqual(["F: Para consertar a Estação de Cura", "20industriais"]);

    repair(world.cave, Object.assign(me, { industrial: 20 }));
    rerender(<HelpHints view={viewOf(world)} />);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("@spec:AC-561 o tutorial mostra o conserto do armazém e da estação acontecendo no jogo", () => {
    const play = (say: string) => {
      const step = base.steps.find((candidate) => candidate.say.includes(say))!;
      const world = buildStep(base, step);
      for (const action of step.acts ?? []) action.run(world, 0);
      return world;
    };
    const warehouse = play("vem quebrado");
    expect(warehouse.cave.warehouses.vermelho).toMatchObject({ points: 0 });
    expect(warehouse.player("eu").points).toBe(0);
    expect(play("estação de cura").cave.stations.find((station) => station.team === "vermelho")!.built).toBe(true);
    expect(base.steps.map((step) => step.say).join(" ")).not.toMatch(/compre o armazém/i);
  });
});

describe("be61 — a estação no chão", () => {
  it("@spec:AC-562 quebrada é a base rachada; pronta, o círculo verde animado, no meio da célula dela", () => {
    const { world, me, spot } = besideBuilding("estacao_cura");
    const floor = new FakeNode();
    const stations = createStations(PIXI, asLayer(floor), frames);
    stations.sync(viewOf(world));
    const ours = () => floor.children.find((sprite) => sprite.position.x === (spot.x + 0.5) * TILE_PX && sprite.position.y === (spot.y + 0.5) * TILE_PX)!;
    expect(ours().texture).toBe("estacao-quebrada");
    expect(stations.update(500)).toBe(false);

    Object.assign(me, { points: 50, industrial: 20 });
    repair(world.cave, me);
    stations.sync(viewOf(world));
    expect(ours().texture).toBe("estacao-cura-0");
    expect(stations.update(200)).toBe(true);
    expect(ours().texture).toBe("estacao-cura-1");
    // Fora de vista, a já vista continua lá.
    stations.sync({ ...viewOf(world), stations: undefined });
    expect(ours().texture).toBe("estacao-cura-1");
    // A peça quebrada do armazém também tem desenho de reserva enquanto a arte não carrega.
    expect(structureArt({ type: "armazem_quebrado", team: "vermelho", damaged: false }).length).toBeGreaterThan(0);
  });
});

describe("be61 — quem se cura", () => {
  afterEach(() => jest.useRealTimers());

  it("@spec:AC-565 a cada pulso sobe '+5' verde no boneco, as bolhas aparecem e o som de bolhas toca", () => {
    jest.useFakeTimers();
    const { world, me } = besideBuilding("estacao_cura");
    Object.assign(me, { points: 50, industrial: 20 });
    repair(world.cave, me);
    me.health = 60;

    const scene = new FakeNode();
    const actors = createActors(PIXI, asLayer(scene), frames);
    const before = viewOf(world);
    actors.sync(before, 0);
    const { container, rerender } = render(<PlayerSprite sprite={before.self} self />);

    drainSounds(world.cave);
    stepCave(world.cave, () => 10_000);
    stepCave(world.cave, () => 11_000);
    const after = viewOf(world);
    rerender(<PlayerSprite sprite={after.self} self />);
    expect(healNumbers(container)).toEqual(["+5"]);
    expect(container.querySelector("[data-heal-number]")).toHaveClass("damage-number", "text-green-400");

    actors.sync(after, 1000);
    actors.update(1000, { self: after.selfAt!, others: new Map(), lookAngle: 0 });
    expect(textures(scene)).toContain("bolhas-cura-0");
    expect(soundsHeardBy(drainSounds(world.cave), me.exact, "eu").map((sound) => sound.key)).toContain("cura-bolhas");

    act(() => jest.advanceTimersByTime(999));
    expect(healNumbers(container)).toEqual([]);
  });

  it("@spec:AC-565 o aliado à vista também mostra o '+N'; vida que volta sem cura não mostra", () => {
    const sprite = viewOf(besideBuilding("estacao_cura").world).self;
    const ally = render(<PlayerSprite sprite={{ ...sprite, health: 97 }} />);
    ally.rerender(<PlayerSprite sprite={{ ...sprite, health: 100, heals: 1 }} />);
    expect(healNumbers(ally.container)).toEqual(["+3"]);

    const revived = render(<PlayerSprite sprite={{ ...sprite, health: 0 }} self />);
    revived.rerender(<PlayerSprite sprite={{ ...sprite, health: 100 }} self />);
    expect(healNumbers(revived.container)).toEqual([]);
  });
});
