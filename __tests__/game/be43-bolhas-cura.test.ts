import { spawnPlayer } from "@/app/game/cave";
import { drinkPotion, healAlly, stepPotions } from "@/app/game/potion";
import { shopItem } from "@/app/game/shop";
import { drainSounds } from "@/app/game/sound";
import type { Cave, CaveMap, CavePlayer, CellChar } from "@/app/types/cave";
import { caveWithoutHouses, place } from "@/test-utils/cave-fixture";

function openMap(): CaveMap {
  const [width, height] = [20, 12];
  const cells: CellChar[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) cells.push(x === 0 || y === 0 || x === width - 1 || y === height - 1 ? "X" : ".");
  }
  cells[2 * width + 2] = "r";
  cells[9 * width + 17] = "b";
  return { width, height, cells, flags: { vermelho: { x: 2, y: 2 }, azul: { x: 17, y: 9 } } };
}

function setup() {
  const cave = caveWithoutHouses(openMap());
  const red = spawnPlayer(cave, "red", "merlin", "vermelho");
  const ana = spawnPlayer(cave, "ana", "Ana", "vermelho");
  place(red, 8, 5);
  place(ana, 9, 5);
  return { cave, red, ana };
}

function holdPotion(player: CavePlayer) {
  const { weapon } = shopItem("pocao-vida-pequena");
  player.slots[1] = { weapon, progress: weapon.price, ammo: 0 };
  player.selectedSlot = 1;
}

const heard = (cave: Cave) => drainSounds(cave).map((sound) => [sound.key, sound.position]);

describe("be43 — bolhas na cura", () => {
  it("@spec:AC-426 beber a poção toca as bolhas no começo e uma bolha quando cura; sem lata de refrigerante", () => {
    const { cave, red } = setup();
    holdPotion(red);
    red.health = 40;
    drainSounds(cave);

    expect(drinkPotion(cave, red, 1000)).toBe("started");
    expect(heard(cave)).toEqual([["cura-bolhas", red.exact]]);

    stepPotions(cave, 1500);
    expect(heard(cave)).toEqual([]);

    stepPotions(cave, 1800);
    expect(red.health).toBe(65);
    expect(heard(cave)).toEqual([["cura-bolha-fim", red.exact]]);
  });

  it("@spec:AC-426 curar o aliado toca as bolhas e a bolha do fim em quem é curado", () => {
    const { cave, red, ana } = setup();
    holdPotion(red);
    ana.health = 30;
    drainSounds(cave);

    expect(healAlly(cave, red, 1000)).toBe("started");
    expect(heard(cave)).toEqual([["cura-bolhas", ana.exact]]);
    stepPotions(cave, 1800);
    expect(heard(cave)).toEqual([["cura-bolha-fim", ana.exact]]);
  });
});
