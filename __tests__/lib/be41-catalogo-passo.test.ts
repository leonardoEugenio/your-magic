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

describe("be41 — passo no catálogo", () => {
  it("@spec:AC-419 o passo usa variações aprovadas da passos-terra, em mono, com a altura variando", () => {
    const spec = SOUND_CATALOG.passo;
    expect(soundSpecSchema.safeParse(spec).success).toBe(true);
    const aprovadosPasso = [aprovados["dash-movimento/passos-terra"]].flat();
    expect(spec.files.length).toBeGreaterThan(0);
    for (const file of spec.files) {
      expect(aprovadosPasso).toContain(file);
      const arquivo = path.join(RAIZ, "public/sounds", `${file}.wav`);
      expect(fs.readFileSync(arquivo).readUInt16LE(22)).toBe(1); // canais
    }
    expect(spec.pitchVariance).toBeGreaterThan(0);
  });

  it("@spec:AC-419 o passo é mais baixo que o clique da mineradora e o resto do catálogo cabe em 15 dB", () => {
    const db = (key: SoundKey) => effectiveDb(SOUND_CATALOG[key]);
    expect(db("passo")).toBeLessThan(db("clique-mineradora"));
    // be43: o usuário pediu o passo a −46 dB, fora dos 15 dB (AC-425).
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map(db);
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });

  it("@spec:AC-418 o passo se ouve até 5 células e some a partir de 6", () => {
    const { range } = SOUND_CATALOG.passo.profile;
    expect(range).toBeGreaterThan(5);
    expect(range).toBeLessThanOrEqual(6);
  });
});
