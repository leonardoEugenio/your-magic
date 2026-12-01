import { plant } from "@/app/game/charge";
import { fire } from "@/app/game/projectile";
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
}

const plins = (cave: Cave) => drainSounds(cave).filter((sound) => sound.key === "sem-municao");

describe("be43 — som de munição acabando", () => {
  it("@spec:AC-427 o tiro que zera a Pistola toca sem-municao só para quem atirou; o tiro antes não", () => {
    const { cave, p1 } = inNoMansLand(".");
    place(p1, 30, 4);
    hold(p1, "pistola", 2);
    drainSounds(cave);

    expect(fire(cave, p1, 1000)).toBe("shot");
    expect(plins(cave)).toEqual([]);

    expect(fire(cave, p1, 2000)).toBe("shot");
    const eventos = plins(cave);
    expect(eventos).toEqual([expect.objectContaining({ key: "sem-municao", position: p1.exact, listenerId: "p1" })]);
    expect(soundsHeardBy(eventos, p1.exact, "p1").map((s) => s.key)).toEqual(["sem-municao"]);
    expect(soundsHeardBy(eventos, p1.exact, "p2")).toEqual([]);
  });

  it("@spec:AC-427 plantar o último C4 toca sem-municao para quem plantou", () => {
    const { cave, p1 } = inNoMansLand(".");
    place(p1, 30, 4);
    hold(p1, "c4", 1);
    drainSounds(cave);

    expect(plant(cave, p1)).toBe("planted");
    expect(plins(cave)).toEqual([expect.objectContaining({ position: p1.exact, listenerId: "p1" })]);
  });

  it("@spec:AC-427 o Arco, que recarrega sozinho, não toca o som a cada flecha", () => {
    const { cave, p1 } = inNoMansLand(".");
    place(p1, 30, 4);
    hold(p1, "arco", 1);
    drainSounds(cave);

    expect(fire(cave, p1, 1000)).toBe("shot");
    expect(plins(cave)).toEqual([]);
  });
});
