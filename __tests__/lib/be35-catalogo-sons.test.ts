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
const variacoesAprovadas = new Set(Object.values(aprovados).flat());
const NOVOS: SoundKey[] = ["moeda-compra", "espada-corta-ar"];

describe("be35 — moeda e espada no catálogo", () => {
  it("@spec:AC-346 moeda e espada têm parâmetros válidos e arquivos aprovados, mono; a moeda toca no centro", () => {
    for (const key of NOVOS) {
      const spec = SOUND_CATALOG[key];
      expect(soundSpecSchema.safeParse(spec).success).toBe(true);
      for (const file of spec.files) {
        const arquivo = path.join(RAIZ, "public/sounds", `${file}.wav`);
        expect(variacoesAprovadas.has(file)).toBe(true);
        expect(fs.readFileSync(arquivo).readUInt16LE(22)).toBe(1); // canais
      }
    }
    expect(SOUND_CATALOG["moeda-compra"].profile.pan).toBe(0);
  });

  it("@spec:AC-346 os dois ficam entre o clique da mineradora e a explosão, e o catálogo cabe em 15 dB", () => {
    const db = (key: SoundKey) => effectiveDb(SOUND_CATALOG[key]);
    for (const key of NOVOS) {
      expect(db(key)).toBeGreaterThan(db("clique-mineradora"));
      expect(db(key)).toBeLessThan(db("bomba"));
    }
    // be43: o usuário pediu o passo a −46 dB, fora dos 15 dB do catálogo (AC-425).
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map(db);
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });
});
