import { attack, look, spawnPlayer } from "@/app/game/cave";
import { buildView } from "@/app/game/vision";
import { AUTO_HIT_COOLDOWN_FACTOR, PUNCH_BLOCK_COOLDOWN_MS } from "@/app/game/melee";
import { getCell, place, setCell, setup, step } from "@/test-utils/cave-fixture";

// O vermelho do fixture nasce na base (4,4); a célula (2,1) acima de (2,2) é parede.
function atWallAbove() {
  const { cave, p1 } = setup();
  place(p1, 2, 2);
  setCell(cave.map, 2, 1, "#");
  return { cave, p1 };
}

describe("mira só vira o rosto (be15)", () => {
  it("@spec:AC-164 com a mira para o lado oposto, andar contra a parede continua batendo nela", () => {
    const { cave, p1 } = atWallAbove();

    // Mira para baixo (90°), parede em cima.
    expect(look(cave, "p1", 90)).toBe(true);
    expect(p1.facing).toBe("right");
    expect(p1.aimAngle).toBe(0);

    expect(step(cave, "p1", "up", 1000)).toBe("punched"); // racha (vida 2)
    // Encostando num bloco o soco espera 2 × 300 ms (be21).
    expect(step(cave, "p1", "up", 1000 + PUNCH_BLOCK_COOLDOWN_MS * AUTO_HIT_COOLDOWN_FACTOR)).toBe("punched"); // quebra
    expect(getCell(cave.map, 2, 1)).toBe(".");
    expect(p1.position).toEqual({ x: 2, y: 2 });
    // A direção do passo vem só do passo, não da mira.
    expect(p1.facing).toBe("up");
    expect(p1.lookAngle).toBe(90);
    expect(p1.points).toBe(1);
  });

  it("@spec:AC-164 mirar não muda a direção do golpe do Espaço, que segue o ângulo do ataque", () => {
    const { cave, p1 } = setup();
    p1.position = { x: 2, y: 2 };
    setCell(cave.map, 3, 2, "#");

    look(cave, "p1", -90);
    expect(attack(cave, "p1", 1000, 0)).toBe("cracked");
    expect(p1.facing).toBe("right");
    // O ataque também leva a mira dele para o rosto.
    expect(p1.lookAngle).toBe(0);
  });

  it("@spec:AC-163 a mira de um jogador aparece na view de quem o vê", () => {
    const { cave } = setup();
    spawnPlayer(cave, "p2", "morgana", "vermelho");

    look(cave, "p1", 135);
    const seenByP2 = buildView(cave, "p2").players.find((player) => player.username === "merlin");
    expect(seenByP2?.lookAngle).toBe(135);
  });

  it("@spec:AC-166 mira que muda menos de 1 grau não conta como mudança", () => {
    const { cave, p1 } = setup();
    expect(look(cave, "p1", 45)).toBe(true);
    expect(look(cave, "p1", 45.5)).toBe(false);
    expect(p1.lookAngle).toBe(45);
    // Perto da volta de -180/180 a diferença é pequena, não 359 graus.
    expect(look(cave, "p1", 180)).toBe(true);
    expect(look(cave, "p1", -179.6)).toBe(false);
  });
});
