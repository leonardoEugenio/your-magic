import { hearingVolume } from "@/app/game/sound";
import { MASTER_VOLUME, SOUND_CATALOG } from "@/app/lib/sound-catalog";
import { MAX_VOICES, REPEAT_MS, playHeardSounds, playSound, playbackOf, playbackRate, resetSoundPlayer } from "@/app/lib/sound-player";

// AudioContext falso: guarda cada som tocado (buffer, altura, volume e lado) e conta as decodificações.
type Tocado = { buffer: unknown; rate: number; volume: number; pan: number };
let tocados: Tocado[];
let decodificados: string[];
let fetchMock: jest.Mock;

class FakeAudioContext {
  state = "running";
  destination = {};
  resume = () => Promise.resolve();
  decodeAudioData = (data: string) => {
    decodificados.push(data);
    return Promise.resolve({ url: data });
  };
  createBufferSource() {
    const source = {
      buffer: null as unknown,
      playbackRate: { value: 1 },
      onended: null as null | (() => void),
      connect: (next: unknown) => next,
      disconnect: () => {},
      start: () => tocados.push({ buffer: source.buffer, rate: source.playbackRate.value, volume: ganho.gain.value, pan: lado.pan.value }),
    };
    const ganho = { gain: { value: 0 }, connect: (next: unknown) => next };
    const lado = { pan: { value: 0 }, connect: (next: unknown) => next };
    this.ultimo = { ganho, lado };
    return source;
  }
  ultimo!: { ganho: { gain: { value: number } }; lado: { pan: { value: number } } };
  createGain() {
    return this.ultimo.ganho;
  }
  createStereoPanner() {
    return this.ultimo.lado;
  }
}

const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
  tocados = [];
  decodificados = [];
  fetchMock = jest.fn((url: string) => Promise.resolve({ arrayBuffer: () => Promise.resolve(url) }));
  (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
  (globalThis as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
  resetSoundPlayer();
});

describe("be29 — o navegador toca com distância e direção", () => {
  it("@spec:AC-292 o volume é o do som × a queda pela distância, e o lado segue a direção", () => {
    const perfil = SOUND_CATALOG.tiro.profile;
    expect(playbackOf("tiro", 0, 0)).toEqual({ volume: perfil.volume * MASTER_VOLUME, pan: 0 });
    const longe = playbackOf("tiro", -8, 0);
    expect(longe.volume).toBeCloseTo(hearingVolume(8, perfil) * MASTER_VOLUME);
    expect(longe.volume).toBeLessThan(playbackOf("tiro", -4, 0).volume);
    expect(longe.pan).toBeLessThan(0);
    expect(playbackOf("tiro", 5, 0).pan).toBeGreaterThan(0);
    expect(playbackOf("tiro", 0, 6).pan).toBeCloseTo(0);
    expect(playbackOf("tiro", 20, 0).volume).toBe(0);
  });

  it("@spec:AC-292 o som que chega do servidor toca com esse volume e esse lado", async () => {
    playHeardSounds([{ id: 1, key: "bomba", dx: 6, dy: 0 }]);
    await esperar();
    expect(tocados).toHaveLength(1);
    expect(tocados[0].volume).toBeCloseTo(playbackOf("bomba", 6, 0).volume);
    expect(tocados[0].pan).toBeCloseTo(playbackOf("bomba", 6, 0).pan);
  });
});

describe("be29 — o som não pesa no jogo", () => {
  it("@spec:AC-297 o arquivo é baixado e decodificado uma vez só, mesmo tocando várias vezes", async () => {
    for (let i = 0; i < 5; i++) playSound("bomba", { volume: 1, pan: 0 }, i * 100);
    await esperar();
    expect(tocados).toHaveLength(5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(decodificados).toEqual(["/sounds/bomba-v4.wav"]);
  });

  it("@spec:AC-297 acima de 12 sons ao mesmo tempo o novo é ignorado", async () => {
    expect(MAX_VOICES).toBe(12);
    for (let i = 0; i < 13; i++) playSound("bomba", { volume: 1, pan: 0 }, i * 100);
    await esperar();
    expect(tocados).toHaveLength(12);
  });

  it("@spec:AC-297 o mesmo som de novo em menos de 40 ms toca uma vez só; outro som, não conta", async () => {
    expect(REPEAT_MS).toBe(40);
    playSound("bomba", { volume: 1, pan: 0 }, 1000);
    playSound("bomba", { volume: 1, pan: 0 }, 1039);
    playSound("tiro", { volume: 1, pan: 0 }, 1039);
    playSound("bomba", { volume: 1, pan: 0 }, 1040);
    await esperar();
    expect(tocados).toHaveLength(3);
  });
});

describe("be29 — altura e variações", () => {
  it("@spec:AC-298 a altura fica sempre entre pitch × (1 − variação) e pitch × (1 + variação)", () => {
    const spec = { ...SOUND_CATALOG["bloco-quebra"], pitch: 1.2, pitchVariance: 0.1 };
    expect(playbackRate(spec, () => 0)).toBeCloseTo(1.08);
    expect(playbackRate(spec, () => 1)).toBeCloseTo(1.32);
    for (let i = 0; i < 50; i++) {
      const rate = playbackRate(spec);
      expect(rate).toBeGreaterThanOrEqual(1.08);
      expect(rate).toBeLessThanOrEqual(1.32);
    }
  });

  it("@spec:AC-298 as variações aprovadas se alternam e cada toque usa a altura do catálogo", async () => {
    const { files, pitch, pitchVariance } = SOUND_CATALOG["bloco-quebra"];
    for (let i = 0; i < 4; i++) playSound("bloco-quebra", { volume: 1, pan: 0 }, i * 100);
    await esperar();
    // 4 toques com 3 variações: cada uma toca antes de alguma repetir (a ordem de início depende do download).
    expect(tocados.map(({ buffer }) => (buffer as { url: string }).url).sort()).toEqual(
      [files[0], files[0], files[1], files[2]].map((file) => `/sounds/${file}.wav`).sort(),
    );
    for (const { rate } of tocados) {
      expect(rate).toBeGreaterThanOrEqual(pitch * (1 - pitchVariance));
      expect(rate).toBeLessThanOrEqual(pitch * (1 + pitchVariance));
    }
  });
});
