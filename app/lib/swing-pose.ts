// Como a arma se move em cada golpe de perto (só aparência): o arco da espada e da picareta,
// o combo de 4 golpes da espada, o golpe pesado do machado e o soco. Tudo função pura do
// andamento do golpe `u` (0 a 1). `angle` é o desvio da mira em graus; `push` avança a arma
// na direção da mira, em pixels.

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

// Golpe em arco em três tempos: levanta a arma para trás (preparo), desce rápido
// e com força até o fim do arco (impacto) e volta ao repouso. `angle` é o desvio
// da mira em graus; `push` avança a arma na direção da mira, em pixels.
const WINDUP_END = 0.28;
const IMPACT_END = 0.55;
const easeOut = (t: number) => 1 - (1 - t) ** 2;

// `back`: até onde a arma levanta no preparo · `through`: até onde ela vai no impacto (graus).
function arcSwing(u: number, back: number, through: number): { angle: number; push: number } {
  if (u < WINDUP_END) {
    const t = u / WINDUP_END;
    return { angle: lerp(0, back, easeOut(t)), push: -2 * t };
  }
  if (u < IMPACT_END) {
    const t = (u - WINDUP_END) / (IMPACT_END - WINDUP_END);
    return { angle: lerp(back, through, t * t), push: lerp(-2, 5, t) };
  }
  const t = (u - IMPACT_END) / (1 - IMPACT_END);
  return { angle: lerp(through, 0, easeOut(t)), push: lerp(5, 0, t) };
}

export const swingPhase = (u: number) => arcSwing(u, -105, 60);

// Estocada: puxa a arma para trás, espeta reto na direção da mira, segura um instante e volta.
const THRUST_HOLD_END = 0.72;
function thrustPhase(u: number): { angle: number; push: number } {
  if (u < WINDUP_END) {
    const t = easeOut(u / WINDUP_END);
    return { angle: -12 * t, push: -5 * t };
  }
  if (u < IMPACT_END) {
    const t = (u - WINDUP_END) / (IMPACT_END - WINDUP_END);
    return { angle: lerp(-12, 0, t), push: lerp(-5, 10, t * t) };
  }
  if (u < THRUST_HOLD_END) return { angle: 0, push: 10 };
  return { angle: 0, push: lerp(10, 0, easeOut((u - THRUST_HOLD_END) / (1 - THRUST_HOLD_END))) };
}

// Combo da espada (só aparência: o acerto, o alcance e o tempo são os mesmos nos quatro).
// Golpes seguidos (com pouco tempo entre um e outro) passam de um para o próximo, e quem para
// de bater volta ao primeiro. Cada golpe tem o desenho do corte na folha efeitos/golpes (`slash`),
// que pode vir espelhado (`mirrored`: o corte vem de baixo para cima).
export const SWORD_COMBO_RESET_MS = 800;
export const SWORD_COMBO = [
  { slash: "espada", mirrored: false, phase: (u: number) => arcSwing(u, -105, 60) }, // de cima para baixo
  { slash: "espada", mirrored: true, phase: (u: number) => arcSwing(u, 105, -60) }, // de baixo para cima
  { slash: "varrida", mirrored: false, phase: (u: number) => arcSwing(u, -135, 128) }, // varrida de lado
  { slash: "estocada", mirrored: false, phase: thrustPhase }, // estocada que fecha o combo
];

// Qual golpe do combo vem agora: o próximo se o anterior foi há pouco, senão o primeiro.
export function nextComboMove(current: number, sinceLastMs: number): number {
  return sinceLastMs < SWORD_COMBO_RESET_MS ? (current + 1) % SWORD_COMBO.length : 0;
}

// Quadro do corte da espada em cada momento do golpe; null = sem corte.
const SWORD_SLASH_STARTS = [0.3, 0.4, 0.58, 0.76];
const SWORD_SLASH_END = 0.94;

export function swordSlashFrame(move: number, u: number): string | null {
  if (u < SWORD_SLASH_STARTS[0] || u >= SWORD_SLASH_END) return null;
  return `${SWORD_COMBO[move].slash}-${SWORD_SLASH_STARTS.filter((start) => u >= start).length - 1}`;
}

// Quadro do estalo do soco (no ponto mais esticado); null = sem estalo.
const POP_STARTS = [0.35, 0.55, 0.8];
export const POP_REACH = 15;

export function punchPopFrame(u: number): string | null {
  return u < POP_STARTS[0] ? null : `estalo-${POP_STARTS.filter((start) => u >= start).length - 1}`;
}

// Golpe do machado, pesado, em quatro tempos: levanta bem alto e segura (preparo longo),
// desce seco, passa um pouco do ponto com o peso (pancada) e volta devagar.
const AXE_WINDUP_END = 0.36;
const AXE_IMPACT_END = 0.54;
const AXE_HOLD_END = 0.7;

export function axeSwingPhase(u: number): { angle: number; push: number } {
  if (u < AXE_WINDUP_END) {
    const t = u / AXE_WINDUP_END;
    return { angle: lerp(0, -118, easeOut(t)), push: -3 * t };
  }
  if (u < AXE_IMPACT_END) {
    const t = (u - AXE_WINDUP_END) / (AXE_IMPACT_END - AXE_WINDUP_END);
    return { angle: lerp(-118, 72, t ** 2.4), push: lerp(-3, 6, t) };
  }
  if (u < AXE_HOLD_END) {
    const t = (u - AXE_IMPACT_END) / (AXE_HOLD_END - AXE_IMPACT_END);
    return { angle: 72 + 4 * Math.sin(Math.PI * t), push: 6 };
  }
  const t = (u - AXE_HOLD_END) / (1 - AXE_HOLD_END);
  return { angle: lerp(72, 0, easeOut(t)), push: lerp(6, 0, t) };
}

// Quadro do corte do machado (folha efeitos/machado) em cada momento do golpe; null = sem corte.
// Nasce quando a arma começa a descer e some antes de o golpe acabar.
const AXE_SLASH_STARTS = [0.4, 0.47, 0.6, 0.74];
const AXE_SLASH_END = 0.9;

export function axeSlashFrame(u: number): string | null {
  if (u < AXE_SLASH_STARTS[0] || u >= AXE_SLASH_END) return null;
  return `golpe-${AXE_SLASH_STARTS.filter((start) => u >= start).length - 1}`;
}

// Quadro da poeira da pancada no chão: começa no impacto, 4 quadros; null = sem poeira.
const AXE_DUST_STEP = 0.11;
// Onde o machado bate, a partir da mão: tantos pixels na direção da mira, e a altura do chão.
export const AXE_DUST_REACH = 22;
export const AXE_DUST_GROUND = 11;

export function axeDustFrame(u: number): string | null {
  const frame = Math.floor((u - AXE_IMPACT_END) / AXE_DUST_STEP);
  return frame >= 0 && frame < 4 ? `poeira-${frame}` : null;
}

// Quanto o boneco avança com o golpe (pixels), forte no impacto. `heavy`: o machado, que demora mais a descer.
export function swingLunge(u: number, heavy = false): number {
  const start = heavy ? AXE_WINDUP_END : WINDUP_END;
  return 3.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - start) / (1 - start))));
}

// Desvio da arma no golpe: o machado é pesado, a espada segue o combo (`comboMove`, 0 a 3) e o resto varre um arco.
export function swingOf(frame: string, u: number, comboMove: number): { angle: number; push: number } {
  if (frame === "machado") return axeSwingPhase(u);
  return frame === "espada" ? SWORD_COMBO[comboMove].phase(u) : swingPhase(u);
}

// Onde acaba o preparo do golpe (a arma cresce um pouco a partir daqui). `heavy`: o machado.
export const windupEnd = (heavy: boolean) => (heavy ? AXE_WINDUP_END : WINDUP_END);
