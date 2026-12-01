import { attack } from "@/app/game/cave";
import { shopItem } from "@/app/game/shop";
import { drainSounds, soundsHeardBy } from "@/app/game/sound";
import type { Cave, CavePlayer } from "@/app/types/cave";
import type { ShopItemId } from "@/app/types/shop";
import { place } from "@/test-utils/cave-fixture";
import { inNoMansLand } from "@/test-utils/no-mans-land";

// Põe a arma da loja na mão do jogador com `ammo` de munição.
function hold(player: CavePlayer, id: ShopItemId, ammo: number) {
  const { weapon } = shopItem(id);
  player.slots[1] = { weapon, progress: weapon.price, ammo };
  player.selectedSlot = 1;
  return weapon;
}

const plins = (cave: Cave) => drainSounds(cave).filter((sound) => sound.key === "sem-municao");

function armed(id: ShopItemId, ammo: number) {
  const { cave, p1 } = inNoMansLand(".");
  place(p1, 30, 4);
  const weapon = hold(p1, id, ammo);
  drainSounds(cave);
  return { cave, p1, weapon };
}

describe("be43 — plin ao tentar atirar sem munição", () => {
  it("@spec:AC-427 o último tiro não toca; tentar atirar sem bala toca sem-municao só para quem tentou", () => {
    const { cave, p1, weapon } = armed("pistola", 1);

    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    expect(plins(cave)).toEqual([]);

    const seco = 1000 + weapon.cooldown;
    expect(attack(cave, "p1", seco, 0)).toBe("no-ammo");
    const eventos = plins(cave);
    expect(eventos).toEqual([expect.objectContaining({ key: "sem-municao", position: p1.exact, listenerId: "p1" })]);
    expect(soundsHeardBy(eventos, p1.exact, "p1").map((s) => s.key)).toEqual(["sem-municao"]);
    expect(soundsHeardBy(eventos, p1.exact, "p2")).toEqual([]);
  });

  it("@spec:AC-427 com o botão segurado o plin repete no ritmo da arma, não a cada pedido", () => {
    const { cave, weapon } = armed("pistola", 0);

    expect(attack(cave, "p1", 1000, 0)).toBe("no-ammo");
    expect(attack(cave, "p1", 1010, 0)).toBe("too-soon");
    expect(attack(cave, "p1", 1000 + weapon.cooldown - 1, 0)).toBe("too-soon");
    expect(plins(cave)).toHaveLength(1);

    expect(attack(cave, "p1", 1000 + weapon.cooldown, 0)).toBe("no-ammo");
    expect(plins(cave)).toHaveLength(1);
  });

  it("@spec:AC-427 tentar plantar C4 sem carga toca o plin", () => {
    const { cave, p1 } = armed("c4", 0);
    expect(attack(cave, "p1", 1000, 0)).toBe("no-ammo");
    expect(plins(cave)).toEqual([expect.objectContaining({ position: p1.exact, listenerId: "p1" })]);
  });

  it("@spec:AC-427 o arco não toca enquanto a flecha volta sozinha", () => {
    const { cave } = armed("arco", 1);
    expect(attack(cave, "p1", 1000, 0)).toBe("shot");
    for (let now = 1050; now < 1600; now += 50) attack(cave, "p1", now, 0);
    expect(plins(cave)).toEqual([]);
  });
});
