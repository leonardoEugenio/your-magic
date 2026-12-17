import { createCave } from "@/app/game/cave";
import { isDummy } from "@/app/game/dummy";
import { generateMap } from "@/app/game/map";

const dummiesIn = (nodeEnv: "production" | "development") => {
  jest.replaceProperty(process.env, "NODE_ENV", nodeEnv);
  return [...createCave(generateMap(42)).players.values()].filter(isDummy);
};

describe("be61 — espantalho só fora da produção", () => {
  afterEach(() => jest.restoreAllMocks());

  it("@spec:AC-566 em produção uma partida nova não tem espantalho", () => {
    expect(dummiesIn("production")).toEqual([]);
  });

  it("@spec:AC-566 fora da produção há um espantalho por casa, como no be47", () => {
    expect(dummiesIn("development").map((dummy) => dummy.id)).toEqual(["espantalho-vermelho", "espantalho-azul"]);
  });
});
