// Mira enviada ao servidor sem encher a rede (be15): no máximo uma mensagem a
// cada AIM_SEND_INTERVAL_MS, só quando o ângulo mudou pelo menos
// AIM_MIN_CHANGE grau, e a última mira sempre acaba indo (um temporizador
// manda a que ficou pendente).

export const AIM_SEND_INTERVAL_MS = 50;
export const AIM_MIN_CHANGE = 1;

// Diferença entre dois ângulos em graus, de 0 a 180.
export function angleDifference(a: number, b: number): number {
  return Math.abs((((a - b) % 360) + 540) % 360 - 180);
}

type Clock = {
  now: () => number;
  setTimeout: (callback: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
};

const browserClock: Clock = {
  now: () => performance.now(),
  setTimeout: (callback, ms) => setTimeout(callback, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export type AimThrottle = {
  // Uma mira nova (mouse ou direção do passo).
  aim(angle: number): void;
  // O ataque já levou a mira ao servidor: ela conta como enviada.
  sentWith(angle: number): void;
  dispose(): void;
};

export function createAimThrottle(send: (angle: number) => void, clock: Clock = browserClock): AimThrottle {
  let lastSentAngle: number | null = null;
  let lastSentAt = -Infinity;
  let pending: number | null = null;
  let timer: unknown = null;

  function flush() {
    timer = null;
    if (pending === null) return;
    const angle = pending;
    pending = null;
    if (lastSentAngle !== null && angleDifference(angle, lastSentAngle) < AIM_MIN_CHANGE) return;
    lastSentAngle = angle;
    lastSentAt = clock.now();
    send(angle);
  }

  return {
    aim(angle) {
      pending = angle;
      if (timer !== null) return;
      const wait = lastSentAt + AIM_SEND_INTERVAL_MS - clock.now();
      if (wait <= 0) flush();
      else timer = clock.setTimeout(flush, wait);
    },
    sentWith(angle) {
      lastSentAngle = angle;
      lastSentAt = clock.now();
    },
    dispose() {
      if (timer !== null) clock.clearTimeout(timer);
      timer = null;
      pending = null;
    },
  };
}
