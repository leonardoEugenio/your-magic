// Gráficos leves automáticos (só aparência): se o computador não aguenta o
// ritmo, o jogo passa a desenhar menos (canvas em resolução 1 em telas de alta
// densidade, explosões com menos fagulhas e sem brilho nem desfoque). As regras,
// os tempos e o que cada jogador vê do mapa não mudam. PC bom fica na qualidade
// alta e roda na taxa do monitor (60, 144 Hz...), sem limite.

// Média acima disto (menos de ~40 quadros por segundo) por uma janela inteira = PC no limite.
export const SLOW_FRAME_MS = 25;
// Tamanho da janela de medida e quanto ignorar no começo (carregando arte e sons).
export const WINDOW_MS = 3000;
export const WARMUP_MS = 4000;
// Quadro longo demais (aba escondida voltando) não conta.
const IGNORED_FRAME_MS = 250;

export type Quality = "alta" | "leve";

let current: Quality = "alta";
const listeners = new Set<() => void>();

export function currentQuality(): Quality {
  return current;
}

export function subscribeQuality(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setQuality(quality: Quality) {
  if (quality === current) return;
  current = quality;
  // O CSS das explosões e dos brilhos lê este atributo.
  document.documentElement.dataset.quality = quality;
  listeners.forEach((listener) => listener());
}

// Recebe a duração de cada quadro do laço do desenho. Muda para "leve" uma vez
// só (sem voltar sozinho: subir e descer a qualidade faria a tela piscar).
export function createQualityWatch(onLight: () => void) {
  let watched = 0;
  let windowMs = 0;
  let frames = 0;
  return (elapsed: number) => {
    if (current === "leve" || elapsed > IGNORED_FRAME_MS) return;
    watched += elapsed;
    if (watched < WARMUP_MS) return;
    windowMs += elapsed;
    frames += 1;
    if (windowMs < WINDOW_MS) return;
    const average = windowMs / frames;
    windowMs = 0;
    frames = 0;
    if (average <= SLOW_FRAME_MS) return;
    setQuality("leve");
    onLight();
  };
}
