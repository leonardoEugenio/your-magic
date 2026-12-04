/** @jest-environment node */
import fs from "node:fs";
import path from "node:path";
import { SOUND_CATALOG, effectiveDb } from "@/app/lib/sound-catalog";
import { soundSpecSchema } from "@/app/lib/sound-schema";
import { LOCAL_SOUNDS, LOOP_SOUNDS, WORLD_SOUNDS, type SoundKey } from "@/app/types/sound";

const RAIZ = path.resolve(__dirname, "../..");
const PUBLICO = path.join(RAIZ, "public/sounds");
const aprovados: Record<string, string | string[]> = JSON.parse(
  fs.readFileSync(path.join(RAIZ, ".claude/skills/gerar-audio/biblioteca/aprovados.json"), "utf8"),
);
const variacoesAprovadas = new Set(Object.values(aprovados).flat());
const TODOS: SoundKey[] = [...WORLD_SOUNDS, ...LOCAL_SOUNDS, ...LOOP_SOUNDS];
// Os 9 sons de combate da be29 (o equilíbrio do catálogo todo, com os da be34, é o AC-343).
const COMBATE: SoundKey[] = ["bomba", "tiro", "flecha-voo", "flecha-acerta", "dash", "bloco-quebra", "clique-mineradora", "acerto-jogador", "dano-recebido"];

describe("be29 — catálogo de sons", () => {
  it("@spec:AC-295 todos os sons têm parâmetros válidos e arquivos que existem em public/sounds", () => {
    expect(Object.keys(SOUND_CATALOG).sort()).toEqual([...TODOS].sort());
    for (const key of TODOS) {
      const spec = SOUND_CATALOG[key];
      expect(soundSpecSchema.safeParse(spec).success).toBe(true);
      for (const file of spec.files) expect(fs.existsSync(path.join(PUBLICO, `${file}.mp3`))).toBe(true);
    }
  });

  it("@spec:AC-295 recusa altura, variação ou volume fora dos limites", () => {
    const base = SOUND_CATALOG.tiro;
    for (const errado of [
      { ...base, pitch: 0.4 },
      { ...base, pitch: 2.1 },
      { ...base, pitchVariance: 0.3 },
      { ...base, files: [] },
      { ...base, profile: { ...base.profile, volume: 1.2 } },
    ]) {
      expect(soundSpecSchema.safeParse(errado).success).toBe(false);
    }
  });

  it("@spec:AC-295 todo arquivo em public/sounds é uma variação aprovada na be24", () => {
    const arquivos = fs.readdirSync(PUBLICO).filter((nome) => /\.(wav|ogg|mp3)$/.test(nome));
    expect(arquivos.length).toBeGreaterThan(0);
    for (const nome of arquivos) expect(variacoesAprovadas.has(nome.replace(/\.\w+$/, ""))).toBe(true);
  });

  it("@spec:AC-296 a explosão é a mais alta, o clique o mais baixo, o tiro acima de flecha, dash e bloco, e tudo cabe em 15 dB", () => {
    const db = Object.fromEntries(COMBATE.map((key) => [key, effectiveDb(SOUND_CATALOG[key])])) as Record<SoundKey, number>;
    const valores = Object.values(db);
    expect(db.bomba).toBe(Math.max(...valores));
    expect(db["clique-mineradora"]).toBe(Math.min(...valores));
    for (const menor of ["flecha-voo", "flecha-acerta", "dash", "bloco-quebra"] as const) expect(db.tiro).toBeGreaterThan(db[menor]);
    expect(Math.max(...valores) - Math.min(...valores)).toBeLessThanOrEqual(15);
  });
});
