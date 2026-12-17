import { playbackOf, resetSoundPlayer, updateLoopSound } from "@/app/lib/sound-player";

// AudioContext falso: cada fonte guarda o arquivo tocado e se termina sozinha quando o teste chama `terminar`.
type Fonte = { arquivo: string; parada: boolean; onended: null | (() => void) };
let fontes: Fonte[];
let ganhos: { gain: { value: number } }[];
let lados: { pan: { value: number } }[];

class FakeAudioContext {
  state = "running";
  destination = {};
  resume = () => Promise.resolve();
  decodeAudioData = (data: string) => Promise.resolve({ url: data });
  createBufferSource() {
    const fonte: Fonte & Record<string, unknown> = {
      arquivo: "",
      parada: false,
      onended: null,
      buffer: null,
      connect: (next: unknown) => next,
      disconnect: () => {},
      start: () => {
        fonte.arquivo = (fonte.buffer as { url: string }).url;
        fontes.push(fonte);
      },
      stop: () => {
        fonte.parada = true;
        fonte.onended?.();
      },
    };
    return fonte;
  }
  createGain() {
    const ganho = { gain: { value: 0 }, connect: (next: unknown) => next, disconnect: () => {} };
    ganhos.push(ganho);
    return ganho;
  }
  createStereoPanner() {
    const lado = { pan: { value: 0 }, connect: (next: unknown) => next };
    lados.push(lado);
    return lado;
  }
}

const esperar = () => new Promise((resolve) => setTimeout(resolve, 0));
const terminar = async (fonte: Fonte) => {
  fonte.onended?.();
  await esperar();
};

beforeEach(() => {
  fontes = [];
  ganhos = [];
  lados = [];
  (globalThis as unknown as { fetch: unknown }).fetch = jest.fn((url: string) => Promise.resolve({ arrayBuffer: () => Promise.resolve(url) }));
  (globalThis as unknown as { AudioContext: unknown }).AudioContext = FakeAudioContext;
  resetSoundPlayer();
});

describe("be34 — zumbido da mineradora em loop no navegador", () => {
  it("@spec:AC-339 começa ao aparecer e emenda v1 e v2 alternando enquanto continua", async () => {
    updateLoopSound("mineradora-ligada", { dx: 3, dy: 0 });
    await esperar();
    expect(fontes.map((f) => f.arquivo)).toEqual(["/sounds/mineradora-ligada-v1.mp3"]);
    await terminar(fontes[0]);
    await terminar(fontes[1]);
    expect(fontes.map((f) => f.arquivo)).toEqual([
      "/sounds/mineradora-ligada-v1.mp3",
      "/sounds/mineradora-ligada-v2.mp3",
      "/sounds/mineradora-ligada-v1.mp3",
    ]);
  });

  it("@spec:AC-339 ajusta volume e lado pela distância a cada view, sem recomeçar o som", async () => {
    updateLoopSound("mineradora-ligada", { dx: 3, dy: 0 });
    await esperar();
    expect(ganhos[0].gain.value).toBeCloseTo(playbackOf("mineradora-ligada", 3, 0).volume);
    expect(lados[0].pan.value).toBeGreaterThan(0);

    updateLoopSound("mineradora-ligada", { dx: -30, dy: 0 });
    await esperar();
    expect(fontes).toHaveLength(1); // o mesmo som continua
    expect(ganhos).toHaveLength(1);
    expect(ganhos[0].gain.value).toBeCloseTo(playbackOf("mineradora-ligada", -30, 0).volume);
    expect(ganhos[0].gain.value).toBeLessThan(playbackOf("mineradora-ligada", 3, 0).volume);
    expect(lados[0].pan.value).toBeLessThan(0);
  });

  it("@spec:AC-339 para quando some da view e não emenda mais nada", async () => {
    updateLoopSound("mineradora-ligada", { dx: 3, dy: 0 });
    await esperar();
    updateLoopSound("mineradora-ligada", undefined);
    await esperar();
    expect(fontes[0].parada).toBe(true);
    expect(fontes).toHaveLength(1);

    // Volta a aparecer: começa de novo.
    updateLoopSound("mineradora-ligada", { dx: 1, dy: 1 });
    await esperar();
    expect(fontes).toHaveLength(2);
  });
});
