import { attack, selectSlot } from "@/app/game/cave";
import { AUTO_HIT_COOLDOWN_FACTOR, PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { Weapon } from "@/app/types/weapon";
import { getCell, place, setCell, setup, step, walkCell } from "@/test-utils/cave-fixture";

// Encostando num bloco, o soco espera o dobro da espera do soco em bloco (be21: 2 × 300 ms).
const AUTO_PUNCH_REST = PUNCH_BLOCK_COOLDOWN_MS * AUTO_HIT_COOLDOWN_FACTOR;

// O vermelho do fixture nasce na base (4,4); a célula (2,1) acima de (2,2) é parede.
function atWallAbove() {
  const { cave, p1 } = setup();
  place(p1, 2, 2);
  setCell(cave.map, 2, 1, "#");
  return { cave, p1 };
}

describe("golpe automático corpo a corpo", () => {
  it("@spec:AC-064 encostar andando com o soco quebra a parede, dá o ponto e anima o soco", () => {
    const { cave, p1 } = atWallAbove();
    // Movimento livre: o passo leva o corpo até a parede e, encostado, bate nela.
    expect(step(cave, "p1", "up", 1000)).toBe("punched"); // racha (vida 2, be11)
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(step(cave, "p1", "up", 1000 + AUTO_PUNCH_REST)).toBe("punched"); // quebra
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    expect(p1.facing).toBe("up");
    expect(p1.points).toBe(1);
    expect(p1.punches).toBe(2);
  });

  it("@spec:AC-065 o golpe automático espera o dobro do intervalo da arma; o Espaço não", () => {
    const { cave, p1 } = atWallAbove();
    // Arma corpo a corpo comum (não o soco, que tem a espera própria em bloco): intervalo de 100 ms, quebra num golpe.
    const hammer: Weapon = { ...STARTING_PUNCH, name: "Martelo", damage: 2 };
    p1.slots[1] = { weapon: hammer, progress: 0, ammo: 0 };
    selectSlot(cave, "p1", 1);

    expect(step(cave, "p1", "up", 1000)).toBe("punched");
    expect(getCell(cave.map, 2, 1)).toBe(".");
    setCell(cave.map, 2, 1, "#"); // outra parede no mesmo lugar, com o corpo encostado
    expect(step(cave, "p1", "up", 1150)).toBe("blocked"); // 150 ms < 200 ms (2 × 100 ms)
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(step(cave, "p1", "up", 1200)).toBe("punched"); // 200 ms depois do golpe
    expect(getCell(cave.map, 2, 1)).toBe(".");

    // O Espaço continua no intervalo normal da arma (100 ms).
    setCell(cave.map, 3, 2, "#");
    expect(attack(cave, "p1", 1300, 0)).toBe("broke");
    expect(p1.points).toBe(3);
  });

  it("@spec:AC-066 rocha e espaço vazio bloqueiam; a bandeira não tem colisão", () => {
    const { cave, p1 } = setup();
    place(p1, 1, 2);
    // O 1º passo leva o corpo até a rocha da borda em (0,2); depois só bloqueia.
    expect(walkCell(cave, "p1", "left", 1000).slice(1)).toEqual(["blocked", "blocked", "blocked"]);
    expect(p1.position).toEqual({ x: 1, y: 2 });

    // Fase B (7281775): dá para andar por cima da bandeira, e ela continua lá.
    place(p1, 3, 4);
    walkCell(cave, "p1", "right", 2000);
    expect(p1.position).toEqual({ x: 4, y: 4 });
    expect(getCell(cave.map, 4, 4)).toBe("r");

    place(p1, 2, 2);
    setCell(cave.map, 2, 1, "#");
    selectSlot(cave, "p1", 1); // espaço vazio
    expect(walkCell(cave, "p1", "up", 3000).slice(1)).toEqual(["blocked", "blocked", "blocked"]);
    expect(getCell(cave.map, 2, 1)).toBe("#");
    expect(p1.points).toBe(0);
    expect(p1.punches).toBe(0);
  });
});
