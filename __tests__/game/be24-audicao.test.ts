import { hearingAt, hearingPan, hearingVolume, hearingVolumeAt } from "@/app/game/sound";
import { soundProfileSchema } from "@/app/lib/sound-schema";
import type { SoundProfile } from "@/app/types/sound";

const LINEAR: SoundProfile = { range: 10, fullVolumeRange: 2, volume: 0.8, falloff: "linear" };
const SUAVE: SoundProfile = { ...LINEAR, falloff: "suave" };

describe("be24 — perfil de audição", () => {
  it("@spec:AC-271 volume cheio até fullVolumeRange e zero de range em diante", () => {
    for (const profile of [LINEAR, SUAVE]) {
      expect(hearingVolume(0, profile)).toBe(0.8);
      expect(hearingVolume(2, profile)).toBe(0.8);
      expect(hearingVolume(10, profile)).toBe(0);
      expect(hearingVolume(25, profile)).toBe(0);
    }
  });

  it("@spec:AC-271 na linear, metade do caminho dá metade do volume", () => {
    expect(hearingVolume(6, LINEAR)).toBeCloseTo(0.4);
  });

  it("@spec:AC-271 na suave a queda começa e termina devagar, e nunca sobe", () => {
    const drop = (from: number, to: number) => hearingVolume(from, SUAVE) - hearingVolume(to, SUAVE);
    expect(hearingVolume(6, SUAVE)).toBeCloseTo(0.4);
    expect(drop(2, 3)).toBeLessThan(drop(5, 6)); // começo mais lento que o meio
    expect(drop(9, 10)).toBeLessThan(drop(5, 6)); // fim mais lento que o meio
    for (const profile of [LINEAR, SUAVE]) {
      let previous = Infinity;
      for (let d = 0; d <= 12; d += 0.25) {
        const volume = hearingVolume(d, profile);
        expect(volume).toBeLessThanOrEqual(previous);
        previous = volume;
      }
    }
  });

  it("@spec:AC-271 a distância entre quem ouve e a fonte é euclidiana", () => {
    // (0,0) a (3,4) são 5 células.
    expect(hearingVolumeAt({ x: 0, y: 0 }, { x: 3, y: 4 }, LINEAR)).toBeCloseTo(hearingVolume(5, LINEAR));
    expect(hearingVolumeAt({ x: 1, y: 1 }, { x: 1, y: 1 }, LINEAR)).toBe(0.8);
  });

  it("@spec:AC-272 aceita um perfil válido", () => {
    expect(soundProfileSchema.safeParse(LINEAR).success).toBe(true);
    expect(soundProfileSchema.safeParse({ ...LINEAR, range: 1, fullVolumeRange: 1 }).success).toBe(true);
    expect(soundProfileSchema.safeParse({ ...LINEAR, range: 50 }).success).toBe(true);
  });

  it("@spec:AC-272 recusa alcance fora de 1 a 50, volume cheio além do alcance, volume fora de 0 a 1 e curva desconhecida", () => {
    const invalid = [
      { ...LINEAR, range: 0.5, fullVolumeRange: 0 },
      { ...LINEAR, range: 51 },
      { ...LINEAR, fullVolumeRange: 11 },
      { ...LINEAR, volume: -0.1 },
      { ...LINEAR, volume: 1.1 },
      { ...LINEAR, falloff: "exponencial" },
      { ...LINEAR, pan: -0.1 },
      { ...LINEAR, pan: 1.5 },
    ];
    for (const profile of invalid) expect(soundProfileSchema.safeParse(profile).success).toBe(false);
  });

  it("@spec:AC-274 fonte à esquerda sai no fone esquerdo e à direita no direito, na medida do pan", () => {
    const quemOuve = { x: 10, y: 10 };
    expect(hearingPan(quemOuve, { x: 6, y: 10 }, LINEAR)).toBeCloseTo(-0.8); // padrão 0,8, toda à esquerda
    expect(hearingPan(quemOuve, { x: 14, y: 10 }, LINEAR)).toBeCloseTo(0.8);
    // Na diagonal (3, 4): dx / distância = 3 / 5.
    expect(hearingPan(quemOuve, { x: 13, y: 14 }, { ...LINEAR, pan: 1 })).toBeCloseTo(0.6);
  });

  it("@spec:AC-274 em cima, embaixo, no mesmo lugar ou com pan 0 o som fica no centro", () => {
    const quemOuve = { x: 10, y: 10 };
    expect(hearingPan(quemOuve, { x: 10, y: 4 }, LINEAR)).toBeCloseTo(0);
    expect(hearingPan(quemOuve, { x: 10, y: 16 }, LINEAR)).toBeCloseTo(0);
    expect(hearingPan(quemOuve, quemOuve, LINEAR)).toBe(0);
    expect(hearingPan(quemOuve, { x: 2, y: 10 }, { ...LINEAR, pan: 0 })).toBeCloseTo(0);
  });

  it("@spec:AC-274 volume e pan juntos para quem ouve", () => {
    expect(hearingAt({ x: 0, y: 0 }, { x: 6, y: 0 }, LINEAR)).toEqual({
      volume: hearingVolume(6, LINEAR),
      pan: expect.closeTo(0.8),
    });
  });
});
