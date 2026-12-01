/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { SOUND_CATALOG, effectiveDb } from "@/app/lib/sound-catalog";
import { soundSpecSchema } from "@/app/lib/sound-schema";
import type { SoundKey } from "@/app/types/sound";

const RAIZ = path.resolve(__dirname, "../..");
const aprovados: Record<string, string | string[]> = JSON.parse(
  fs.readFileSync(path.join(RAIZ, ".claude/skills/gerar-audio/biblioteca/aprovados.json"), "utf8"),
);
const db = (key: SoundKey) => effectiveDb(SOUND_CATALOG[key]);
const canais = (file: string) => fs.readFileSync(path.join(RAIZ, "public/sounds", `${file}.wav`)).readUInt16LE(22);

describe("be43 — sons da cura, da munição e do passo", () => {
  it("@spec:AC-425 o passo fica a cerca de −46 dB, o único fora dos 15 dB do catálogo", () => {
    expect(db("passo")).toBeCloseTo(-46, 0);
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map(db);
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });

  it("@spec:AC-426 a cura toca a cura-refrigerante-v1 aprovada, em mono, na altura original, a −27 dB", () => {
    const spec = SOUND_CATALOG["cura-refrigerante"];
    expect(soundSpecSchema.safeParse(spec).success).toBe(true);
    expect(spec.files).toEqual(["cura-refrigerante-v1"]);
    expect(aprovados["carregamento/cura-refrigerante"]).toBe("cura-refrigerante-v1");
    expect(canais("cura-refrigerante-v1")).toBe(1);
    expect(spec.pitch).toBe(1);
    expect(db("cura-refrigerante")).toBeCloseTo(-27, 0);
  });

  it("@spec:AC-428 o plin da munição é a cura-plin-v5 aprovada, em mono, no centro, a −25 dB", () => {
    const spec = SOUND_CATALOG["sem-municao"];
    expect(soundSpecSchema.safeParse(spec).success).toBe(true);
    expect(spec.files).toEqual(["cura-plin-v5"]);
    expect(aprovados["carregamento/cura-plin"]).toBe("cura-plin-v5");
    expect(canais("cura-plin-v5")).toBe(1);
    expect(spec.profile.pan).toBe(0);
    expect(db("sem-municao")).toBeCloseTo(-25, 0);
  });
});
