/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { SOUND_CATALOG, effectiveDb } from "@/app/lib/sound-catalog";
import { soundSpecSchema } from "@/app/lib/sound-schema";
import { WORLD_SOUNDS, type SoundKey } from "@/app/types/sound";

// Sons da torreta (be39): por ora com arquivos provisórios (ASM-280), até a escolha das
// variações geradas no Mirli. O teste confere o que vale para qualquer arquivo escolhido.

const RAIZ = path.resolve(__dirname, "../..");
const NOVOS: SoundKey[] = ["tiro-metralhadora", "recarga-torreta"];

describe("be39 — sons da torreta no catálogo", () => {
  it("@spec:AC-404 tiro e recarga existem, com WAV mono em public/sounds, e o tiro é ouvido de mais longe", () => {
    for (const key of NOVOS) {
      expect(WORLD_SOUNDS).toContain(key);
      const spec = SOUND_CATALOG[key];
      expect(soundSpecSchema.safeParse(spec).success).toBe(true);
      for (const file of spec.files) {
        const arquivo = path.join(RAIZ, "public/sounds", `${file}.wav`);
        expect(fs.readFileSync(arquivo).readUInt16LE(22)).toBe(1); // canais
      }
    }
    expect(SOUND_CATALOG["tiro-metralhadora"].profile.range).toBeGreaterThan(SOUND_CATALOG["recarga-torreta"].profile.range);
    // be43: o usuário pediu o passo a −46 dB, fora dos 15 dB do catálogo (AC-425).
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map((key) => effectiveDb(SOUND_CATALOG[key]));
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });
});
