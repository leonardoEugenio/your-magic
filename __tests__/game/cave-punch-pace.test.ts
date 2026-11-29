import { attack } from "@/app/game/cave";
import { AUTO_HIT_COOLDOWN_FACTOR, PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";
import { getCell, place, setCell, setup, step } from "@/test-utils/cave-fixture";

// Encostando num bloco, o soco espera 2 × 300 ms (be21); a parede tem vida 2 (be11).
const AUTO_PUNCH_REST = PUNCH_BLOCK_COOLDOWN_MS * AUTO_HIT_COOLDOWN_FACTOR;

// Corredor de paredes acima do jogador (fixture: borda de rocha em y = 0).
function facingWallColumn() {
  const { cave, p1 } = setup();
  place(p1, 2, 3);
  p1.facing = "up";
  setCell(cave.map, 2, 2, "#");
  setCell(cave.map, 2, 1, "#");
  return { cave, p1 };
}

describe("ritmo do soco", () => {
  // be11: o ritmo vem da vida da parede (2 socos de 100 ms), não do intervalo do soco.
  it("@spec:AC-070 com o Espaço, o soco bate num bloco no máximo a cada 300 ms", () => {
    const { cave, p1 } = facingWallColumn();
    p1.facing = "right";
    setCell(cave.map, 3, 3, "#");
    expect(attack(cave, "p1", 1000)).toBe("cracked");
    expect(attack(cave, "p1", 1200)).toBe("too-soon");
    expect(attack(cave, "p1", 1300)).toBe("broke"); // 1º bloco
    p1.facing = "up";
    expect(attack(cave, "p1", 1500)).toBe("too-soon");
    expect(attack(cave, "p1", 1600)).toBe("cracked");
    expect(getCell(cave.map, 2, 2)).toBe("#");
    expect(attack(cave, "p1", 1900)).toBe("broke"); // 2º bloco, 300 ms depois
    expect(getCell(cave.map, 2, 2)).toBe(".");
  });

  // Movimento livre + be21: cada bloco leva 2 golpes, e encostando cada golpe espera 600 ms.
  it("@spec:AC-071 encostar quebra no máximo um bloco a cada 1200 ms", () => {
    const { cave } = facingWallColumn();
    const brokenAt: number[] = [];
    // Segurando a seta para cima: um passo a cada 50 ms.
    for (let now = 1000; now <= 4000; now += 50) {
      step(cave, "p1", "up", now);
      for (const y of [2, 1]) if (getCell(cave.map, 2, y) === "." && !brokenAt[2 - y]) brokenAt[2 - y] = now;
    }
    expect(brokenAt).toEqual([1000 + AUTO_PUNCH_REST, 1000 + 3 * AUTO_PUNCH_REST]);
  });

  it("@spec:AC-072 segurar Espaço e andar juntos não passa de um bloco a cada 600 ms", () => {
    const { cave, p1 } = setup();
    // Corredor horizontal de paredes à direita, na linha y = 7 (abaixo da base).
    place(p1, 1, 7);
    for (let x = 2; x < cave.map.width - 1; x++) setCell(cave.map, x, 7, "#");

    // Como o navegador com as duas teclas seguradas: passo + ataque a cada 50 ms, por 2 s.
    for (let now = 1000; now < 3000; now += 50) {
      step(cave, "p1", "right", now);
      attack(cave, "p1", now, 0);
    }
    // 2 golpes por bloco, 300 ms entre golpes em bloco: 2000 / 600 = 3 blocos.
    expect(p1.points).toBe(Math.floor(2000 / (2 * PUNCH_BLOCK_COOLDOWN_MS)));
  });
});
