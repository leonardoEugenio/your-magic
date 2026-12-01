import { DARK_WALL_HEALTH, WALL_HEALTH, ZONE_COLUMNS, type CaveMap, type CellChar } from "@/app/types/cave";

// Que tipo de bloco cada caractere do mapa é (be19). Lógica pura, sem React.

export type Zone = "base" | "meio";

// Blocos que golpe, tiro e explosão quebram: parede roxa, bloco escuro,
// minério industrial e mina terrestre. Rocha, mineradora e bandeira não quebram.
export function isBreakable(cell: CellChar | null | undefined): boolean {
  return cell === "#" || cell === "D" || cell === "i" || cell === "m";
}

// O minério industrial é duro: só a Picareta (arma com `digArea`) o quebra. Soco, espada, tiro,
// C4 e a explosão da mina terrestre não o quebram. As outras paredes seguem as regras de sempre.
export function canBreakWith(cell: CellChar | null | undefined, weapon: { digArea?: unknown }): boolean {
  if (cell === "i") return weapon.digArea !== undefined;
  return isBreakable(cell);
}

// Chão livre para andar, atirar e golpear: o caminho, a sucata do ferro-velho
// ("S") e as bandeiras ("r", "b"), que são só enfeite e não têm colisão.
export function isOpenGround(cell: CellChar | null | undefined): boolean {
  return cell === "." || cell === "S" || cell === "r" || cell === "b";
}

// Tudo que não é caminho, enfeite nem bandeira tapa a visão.
export function blocksSight(cell: CellChar): boolean {
  return !isOpenGround(cell);
}

// As ZONE_COLUMNS colunas de cada lado são base; o meio é terra de ninguém.
export function zoneAt(map: Pick<CaveMap, "width">, x: number): Zone {
  return x <= ZONE_COLUMNS || x >= map.width - 1 - ZONE_COLUMNS ? "base" : "meio";
}

// Vida do bloco em (x, y): a mina vale como bloco escuro; o minério tem a
// vida do bloco da zona dele; o resto segue a zona.
export function wallHealthAt(map: Pick<CaveMap, "width" | "cells">, x: number, y: number): number {
  const cell = map.cells[y * map.width + x];
  if (cell === "D" || cell === "m") return DARK_WALL_HEALTH;
  if (cell === "#") return WALL_HEALTH;
  return zoneAt(map, x) === "meio" ? DARK_WALL_HEALTH : WALL_HEALTH;
}

// Estágios de rachadura que o jogador vê num bloco danificado (be27).
export const CRACK_STAGES = 4;

// Estágio da rachadura: quartos da vida perdida, arredondado para cima (1 a 4).
// O bloco escuro (5 de vida) passa pelos quatro; a parede roxa (2) salta para o 2.
export function crackStage(damage: number, health: number): number {
  return Math.min(CRACK_STAGES, Math.max(1, Math.ceil((damage / health) * CRACK_STAGES)));
}

// O que o jogador recebe de cada célula: a mina se disfarça de bloco escuro.
export function viewChar(cell: CellChar): CellChar {
  return cell === "m" ? "D" : cell;
}

