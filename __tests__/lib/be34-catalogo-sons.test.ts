/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { SOUND_CATALOG, effectiveDb } from "@/app/lib/sound-catalog";
import { soundSpecSchema } from "@/app/lib/sound-schema";
import type { SoundKey } from "@/app/types/sound";

const RAIZ = path.resolve(__dirname, "../..");
const PUBLICO = path.join(RAIZ, "public/sounds");
const aprovados: Record<string, string | string[]> = JSON.parse(
  fs.readFileSync(path.join(RAIZ, ".claude/skills/gerar-audio/biblioteca/aprovados.json"), "utf8"),
);
const variacoesAprovadas = new Set(Object.values(aprovados).flat());

const NOVOS: SoundKey[] = ["construcao-colocada", "porta-abre", "porta-fecha", "mineradora-liga", "mineradora-ligada", "bip-mina", "troca-item"];

// Canais de um WAV PCM (byte 22 do cabeçalho "fmt ").
function canais(arquivo: string): number {
  return fs.readFileSync(arquivo).readUInt16LE(22);
}

describe("be34 — sons novos no catálogo", () => {
  it("@spec:AC-342 os 7 sons novos têm parâmetros válidos e arquivos aprovados, mono, em public/sounds", () => {
    for (const key of NOVOS) {
      const spec = SOUND_CATALOG[key];
      expect(soundSpecSchema.safeParse(spec).success).toBe(true);
      for (const file of spec.files) {
        const arquivo = path.join(PUBLICO, `${file}.wav`);
        expect(fs.existsSync(arquivo)).toBe(true);
        expect(variacoesAprovadas.has(file)).toBe(true);
        expect(canais(arquivo)).toBe(1);
      }
    }
  });

  it("@spec:AC-342 a mineradora é ouvida até 50 células e a troca de item toca no centro", () => {
    expect(SOUND_CATALOG["mineradora-liga"].profile.range).toBe(50);
    expect(SOUND_CATALOG["mineradora-ligada"].profile.range).toBe(50);
    expect(SOUND_CATALOG["mineradora-ligada"].files).toEqual(["mineradora-ligada-v1", "mineradora-ligada-v2"]);
    expect(SOUND_CATALOG["troca-item"].profile.pan).toBe(0);
  });

  it("@spec:AC-343 os discretos ficam abaixo do clique, portas e construção entre o clique e o tiro, e tudo cabe em 15 dB", () => {
    const db = (key: SoundKey) => effectiveDb(SOUND_CATALOG[key]);
    const clique = db("clique-mineradora");
    const tiro = db("tiro");
    for (const discreto of ["troca-item", "bip-mina", "mineradora-ligada"] as const) expect(db(discreto)).toBeLessThan(clique);
    for (const meio of ["porta-abre", "porta-fecha", "construcao-colocada"] as const) {
      expect(db(meio)).toBeGreaterThan(clique);
      expect(db(meio)).toBeLessThan(tiro);
    }
    // be43: o usuário pediu o passo a −46 dB, fora dos 15 dB do catálogo (AC-425).
    const todos = (Object.keys(SOUND_CATALOG) as SoundKey[]).filter((key) => key !== "passo").map(db);
    expect(db("bomba")).toBe(Math.max(...todos));
    expect(Math.max(...todos) - Math.min(...todos)).toBeLessThanOrEqual(15);
  });
});
