import type { WeaponType } from "@/app/types/weapon";

// Qual quadro de itens.png desenha cada arma e como ela é segurada. A arte é
// feita na diagonal (espada, picareta) ou apontando para a direita (pistola,
// arco); o jogo gira o desenho em volta da empunhadura para apontar a mira.

// "swing": golpe em arco · "recoil": recuo ao disparar · "toss": pulo ao lançar.
export type WeaponMotion = "swing" | "recoil" | "toss";

export type WeaponArt = {
  frame: string;
  // Ícone na loja e na barra, se for diferente do que o boneco segura (a C4 é o bloco; na mão vai o detonador).
  icon?: string;
  // Para onde a ponta aponta no desenho, em graus (zero à direita, horário).
  baseAngle: number;
  // Empunhadura no quadro de 16 × 16, em pixels.
  grip: { x: number; y: number };
  motion: WeaponMotion;
  // Tamanho na mão (1 = o desenho inteiro de 16 × 16). Ícone na loja e na barra não muda.
  handScale?: number;
  // be49: a boca do cano no quadro de 16 × 16 (borda do último pixel): de onde saem o clarão e o cone.
  muzzle?: { x: number; y: number };
};

const ESPADA: WeaponArt = { frame: "espada", baseAngle: -45, grip: { x: 3, y: 12 }, motion: "swing" };
const PICARETA: WeaponArt = { frame: "picareta", baseAngle: -45, grip: { x: 4, y: 13 }, motion: "swing" };
const PISTOLA: WeaponArt = { frame: "pistola", baseAngle: 0, grip: { x: 5, y: 9 }, motion: "recoil", muzzle: { x: 15, y: 6 } };
const ARCO: WeaponArt = { frame: "arco", baseAngle: 0, grip: { x: 11, y: 8 }, motion: "recoil" };
const BOMBA: WeaponArt = { frame: "bomba", baseAngle: 0, grip: { x: 8, y: 9 }, motion: "toss" };
const C4: WeaponArt = { frame: "detonador", icon: "c4", baseAngle: 0, grip: { x: 7, y: 12 }, motion: "recoil" };

// Sniper: desenhada apontando para a direita, segurada pelo gatilho. Binóculo: na mão, de frente.
const MACHADO: WeaponArt = { frame: "machado", baseAngle: -45, grip: { x: 3, y: 13 }, motion: "swing" };
const SHOTGUN: WeaponArt = { frame: "shotgun", baseAngle: 0, grip: { x: 5, y: 11 }, motion: "recoil", muzzle: { x: 16, y: 7.5 } };
const SNIPER: WeaponArt = { frame: "sniper", baseAngle: 0, grip: { x: 7, y: 11 }, motion: "recoil", muzzle: { x: 16, y: 8.5 } };
// O binóculo é pequeno: na mão ele fica com pouco mais da metade do tamanho, sem esconder o boneco.
const BINOCULO: WeaponArt = { frame: "binoculo", baseAngle: 0, grip: { x: 8, y: 10 }, motion: "toss", handScale: 0.55 };
const BATERIA: WeaponArt = { frame: "bateria", baseAngle: 0, grip: { x: 8, y: 9 }, motion: "toss" };

// Armaduras de pedra (be37): só o ícone (não vão para a mão).
const armorIcon = (frame: string): WeaponArt => ({ frame, baseAngle: 0, grip: { x: 8, y: 8 }, motion: "toss" });
const ARMADURAS: Record<string, WeaponArt> = {
  "Armadura de Pedra Leve": armorIcon("armadura-leve"),
  "Armadura de Pedra Média": armorIcon("armadura-media"),
  "Armadura de Pedra Pesada": armorIcon("armadura-pesada"),
};

// Munições da loja: só o ícone.
const MUNICOES: Record<string, WeaponArt> = {
  "Munição leve": armorIcon("municao-leve"),
  "Munição média": armorIcon("municao-media"),
  "Munição pesada": armorIcon("municao-pesada"),
};

// Poções de vida (be40): o frasco de cada tamanho, na mão e no ícone.
const POCOES: Record<string, WeaponArt> = {
  "Poção de Vida Pequena": armorIcon("pocao-vida-pequena"),
  "Poção de Vida Média": armorIcon("pocao-vida-media"),
  "Poção de Vida Grande": armorIcon("pocao-vida-grande"),
};

const BY_NAME: Record<string, WeaponArt> = { ...ARMADURAS, ...MUNICOES, ...POCOES, "Armazém": armorIcon("armazem"), Bateria: BATERIA, Espada: ESPADA, Picareta: PICARETA, Pistola: PISTOLA, Arco: ARCO, C4, Sniper: SNIPER, "Binóculo": BINOCULO, Machado: MACHADO, Shotgun: SHOTGUN };
// Armas sem desenho próprio: o desenho vem do tipo.
const BY_TYPE: Record<WeaponType, WeaponArt> = { corpo_a_corpo: ESPADA, projetil: ARCO, explosiva: BOMBA, raio: PISTOLA, area: BOMBA };

// Desenho da arma em mãos; `null` para o soco (punho) ou sem arma pronta.
export function weaponArt(name: string | null, type: WeaponType | null): WeaponArt | null {
  if (!name || !type || name === "soco") return null;
  return BY_NAME[name] ?? BY_TYPE[type];
}
