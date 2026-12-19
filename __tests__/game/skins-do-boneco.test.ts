/**
 * @jest-environment node
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createLobby, joinLobby, setLobbySkin } from "@/app/game/lobby";
import { SKIN_IDS, isSkinId } from "@/app/game/skins";
import { clientMessageSchema } from "@/app/lib/room-messages";
import { armWith, artOf, bodyFrame, dir8, padWith, SKIN_ART, WEIGHTS, type Dir8 } from "@/app/lib/skin-art";
import { armCurve, punchHand, solveArm } from "@/app/lib/skin-pose";
import { TEAMS } from "@/app/types/room";

// Skins do boneco (só aparência): a escolha na sala, as folhas de cada skin e a conta do braço.

const DIRECTIONS: Dir8[] = ["baixo", "baixo-direita", "direita", "cima-direita", "cima", "cima-esquerda", "esquerda", "baixo-esquerda"];
const sheetFrames = (file: string): Set<string> => {
  const raw = JSON.parse(readFileSync(join(process.cwd(), "public/sprites/personagens/skins", `${file}.json`), "utf8")) as { frames: Record<string, unknown> };
  return new Set(Object.keys(raw.frames));
};

describe("escolha da skin na sala", () => {
  it("todo mundo entra de aventureiro e cada um troca a sua", () => {
    const created = createLobby("ABCDE", { id: "a", username: "ana" }, { name: "sala", isPrivate: false });
    if (!created.ok) throw new Error("sala");
    const joined = joinLobby(created.value, { id: "b", username: "beto" });
    expect(joined.ok && joined.value.skin).toBe("aventureiro");
    expect(setLobbySkin(created.value, "a", "lorde").ok).toBe(true);
    expect(created.value.players.get("a")?.skin).toBe("lorde");
    expect(created.value.players.get("b")?.skin).toBe("aventureiro");
  });

  it("quem não está na sala não troca skin", () => {
    const created = createLobby("ABCDE", { id: "a", username: "ana" }, { name: "sala", isPrivate: false });
    if (!created.ok) throw new Error("sala");
    expect(setLobbySkin(created.value, "x", "lorde")).toEqual({ ok: false, error: "SALA_INEXISTENTE" });
  });

  it("o servidor só aceita skin que existe", () => {
    expect(clientMessageSchema.safeParse({ type: "lobbySkin", skin: "dinossauro" }).success).toBe(true);
    expect(clientMessageSchema.safeParse({ type: "lobbySkin", skin: "../../etc" }).success).toBe(false);
    expect(isSkinId("imperador")).toBe(true);
    expect(isSkinId("nada")).toBe(false);
  });
});

describe("folhas das skins", () => {
  const skins = SKIN_IDS.filter((id) => id !== "aventureiro");

  it.each(skins)("%s tem todos os quadros que o desenho pede, em todas as direções, times e armaduras", (id) => {
    const art = SKIN_ART[id];
    for (const team of TEAMS) {
      for (const file of [art.sheets[team], ...WEIGHTS.map((weight) => art.armorSheets[weight][team])]) {
        const frames = sheetFrames(file);
        for (const facing of DIRECTIONS) {
          for (let index = 0; index < art.idle.length; index++) expect(frames).toContain(`${facing}-parado-${index}`);
          for (let index = 0; index < art.walkFrames; index++) expect(frames).toContain(`${facing}-andar-${index}`);
        }
        if (art.particles) for (let index = 0; index < 4; index++) expect(frames).toContain(`particula-${index}`);
        for (const weight of [undefined, ...WEIGHTS]) {
          const pad = padWith(art, weight);
          if (pad && file === (weight ? art.armorSheets[weight][team] : art.sheets[team])) for (const side of [pad.front, pad.back]) for (let index = 0; index < 2; index++) expect(frames).toContain(`${side}-${index}`);
        }
      }
    }
  });

  it.each(skins)("%s declara a mão e a outra mão em todas as direções que precisam", (id) => {
    const art = SKIN_ART[id];
    for (const facing of DIRECTIONS) expect(art.hand[facing]).toBeDefined();
    // De perfil só há um braço à vista; nas diagonais e de frente/costas, as duas mãos.
    for (const facing of ["baixo-direita", "cima-direita", "baixo-esquerda", "cima-esquerda"] as const) expect(art.offHand[facing]).toBeDefined();
    expect(art.bob.idle).toHaveLength(art.idle.length);
    expect(art.bob.walk).toHaveLength(art.walkFrames);
  });

  it("o aventureiro continua sendo o boneco original", () => {
    expect(artOf("aventureiro")).toBeNull();
    expect(artOf(undefined)).toBeNull();
  });

  it("a armadura pesada troca a manga por pedra e as outras não", () => {
    const art = SKIN_ART.lorde;
    expect(armWith(art, "pesada").color).not.toBe(art.arm.color);
    expect(armWith(art, "leve")).toBe(art.arm);
    expect(armWith(art, undefined)).toBe(art.arm);
  });

  it("escolhe a direção do boneco pela mira (zero à direita, horário)", () => {
    expect(dir8(0)).toBe("direita");
    expect(dir8(90)).toBe("baixo");
    expect(dir8(-90)).toBe("cima");
    expect(dir8(180)).toBe("esquerda");
    expect(dir8(-180)).toBe("esquerda");
    expect(dir8(45)).toBe("baixo-direita");
    expect(dir8(-135)).toBe("cima-esquerda");
  });

  it("parado respira nos tempos da skin e andando troca de quadro", () => {
    const art = SKIN_ART.explorador;
    expect(bodyFrame(art, "baixo", false, 0).name).toBe("baixo-parado-0");
    expect(bodyFrame(art, "baixo", false, 1600).name).toBe("baixo-parado-3");
    expect(bodyFrame(art, "direita", true, 130).name).toBe("direita-andar-1");
  });
});

describe("braço da skin", () => {
  it("a mão nunca se solta do braço, mesmo pedindo muito longe", () => {
    const far = solveArm(0, 0, 100, 0, 3, 3, 1, 24);
    expect(far.handX).toBeCloseTo(24);
    expect(far.stretch).toBeGreaterThan(1);
    const near = solveArm(0, 0, 2, 2, 3, 3, 1);
    expect(Math.hypot(near.elbowX, near.elbowY)).toBeCloseTo(3);
    expect(Math.hypot(near.handX - near.elbowX, near.handY - near.elbowY)).toBeCloseTo(3);
  });

  it("a curva liga o ombro à mão", () => {
    const solved = solveArm(0, 0, 4, 3, 3, 3, 1);
    const points = armCurve(0, 0, solved, 8);
    expect(points).toHaveLength(9);
    expect(points[0]).toEqual([0, 0]);
    expect(points[8][0]).toBeCloseTo(solved.handX);
    expect(points[8][1]).toBeCloseTo(solved.handY);
  });

  it("o soco sai do repouso, chega ao ponto do golpe e volta", () => {
    const shoulder = { x: 0, y: -12 };
    const rest = { x: 7, y: -7 };
    const hit = { x: 21, y: -12 };
    const start = punchHand(shoulder, rest, hit, 0, 0);
    const reach = punchHand(shoulder, rest, hit, 0, 0.5);
    const end = punchHand(shoulder, rest, hit, 0, 1);
    expect(start).toEqual(rest);
    expect(reach.x).toBeCloseTo(hit.x);
    expect(end.x).toBeCloseTo(rest.x);
    expect(end.y).toBeCloseTo(rest.y);
  });
});
