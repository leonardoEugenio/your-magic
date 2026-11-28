import { buildView } from "@/app/game/vision";
import { VIEW_HEIGHT } from "@/app/types/cave";
import { makeCave, makePlayer, setCell } from "@/__tests__/helpers/vision-cave";

describe("visão sem limite", () => {
  it("@spec:AC-208 mantém terreno e jogadores visíveis além do antigo raio", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 10, 20), makePlayer("b", "azul", 40, 20)]);
    setCell(cave, 54, 20, "b");
    const view = buildView(cave, "a");
    expect(view.players).toMatchObject([{ username: "b", x: 40 - view.origin.x, y: 20 - view.origin.y }]);
    expect(view.sightRows?.[20][40]).toBe(".");
    expect(view.sightRows?.[20][54]).toBe("b");
  });

  it("@spec:AC-208 inclui todas as células da janela central sem limite radial", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20)]);
    const view = buildView(cave, "a");
    view.rows.forEach((row) => expect(row).toBe(".".repeat(row.length)));
    expect(view.rows[Math.floor(VIEW_HEIGHT / 2)][20]).toBe(".");
  });

  it("@spec:AC-209 paredes em quina diagonal bloqueiam terreno e jogadores", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 30, 20), makePlayer("b", "azul", 31, 21)]);
    setCell(cave, 31, 20, "#");
    setCell(cave, 30, 21, "#");
    const view = buildView(cave, "a");
    expect(view.players).toEqual([]);
    expect(view.sightRows?.[21][31]).toBe(" ");
  });

  it("@spec:AC-209 parede bloqueia jogadores fora da janela central", () => {
    const cave = makeCave(".", [makePlayer("a", "vermelho", 10, 20), makePlayer("b", "azul", 40, 20)]);
    for (let y = 18; y <= 22; y++) setCell(cave, 25, y, "#");
    expect(buildView(cave, "a").players).toEqual([]);
  });
});
