/** @jest-environment node */
import { spawnSync } from "node:child_process";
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
// Quantos canais o arquivo tem (os sons do jogo são MP3 mono).
const canais = (file: string) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=channels", "-of", "csv=p=0", path.join(RAIZ, "public/sounds", `${file}.mp3`)], { encoding: "utf8" }).stdout.trim());

describe("be43 — sons da cura, da munição e do passo", () => {
  it("@spec:AC-425 o passo fica a cerca de −46 dB, o único fora dos 15 dB do catálogo", () => {
    expect(db("passo")).toBeCloseTo(-46, 0);
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map(db);
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });

  it("@spec:AC-429 as bolhas e a bolha do fim são os cortes aprovados, em mono, até 6 células, a −27 dB", () => {
    for (const [key, file, efeito] of [
      ["cura-bolhas", "cura-bolhas-c1", "carregamento/cura-bolhas"],
      ["cura-bolha-fim", "cura-bolha-fim-c1", "carregamento/cura-bolha-fim"],
    ] as const) {
      const spec = SOUND_CATALOG[key];
      expect(soundSpecSchema.safeParse(spec).success).toBe(true);
      expect(spec.files).toEqual([file]);
      expect(aprovados[efeito]).toBe(file);
      expect(canais(file)).toBe(1);
      expect(spec.profile.range).toBe(6);
      expect(db(key)).toBeCloseTo(-27, 0);
    }
    expect(fs.existsSync(path.join(RAIZ, "public/sounds/cura-refrigerante-v1.mp3"))).toBe(false);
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
