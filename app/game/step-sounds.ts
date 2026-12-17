import { cellAt } from "@/app/game/grid";
import { emitSound } from "@/app/game/sound";
import { structureAt } from "@/app/game/structures";
import type { Cave, CavePlayer, Position } from "@/app/types/cave";

// be34: sons que o andar do jogador dispara. Só o andar conta (dash e empurrão não, ASM-227).

// be41: o passo soa a cada célula andada, ou seja, a cada 2 trocas de perna (ASM-293).
export const LEG_CHANGES_PER_FOOTSTEP = 2;

// Até onde o bip avisa da mina (em células, do centro do jogador ao centro da mina).
export const MINE_BEEP_RANGE = 10;

const isDoor = (cave: Cave, { x, y }: Position) => {
  const type = structureAt(cave, x, y)?.type;
  return type === "porta" || type === "portao";
};

// Depois de um passo que levou o jogador da célula `from` para a atual.
export function stepSounds(cave: Cave, player: CavePlayer, from: Position): void {
  // Porta é coisa do chão: quem anda por cima do telhado (ou da torre) não abre nem fecha nada.
  if (player.floor === 0) doorSounds(cave, from, player.position);
  mineBeeps(cave, player);
}

// Entrar na célula da porta abre; sair dela fecha. Andar dentro dela não toca.
function doorSounds(cave: Cave, from: Position, to: Position): void {
  if (from.x === to.x && from.y === to.y) return;
  if (isDoor(cave, from)) emitSound(cave, "porta-fecha", from);
  if (isDoor(cave, to)) emitSound(cave, "porta-abre", to);
}

// O bip toca uma vez para cada mina que entrou no raio, e só para esse jogador. Sair do raio
// e voltar toca de novo (ASM-226).
function mineBeeps(cave: Cave, player: CavePlayer): void {
  const { x, y } = player.exact;
  const near = new Set<number>();
  for (let cy = Math.floor(y - MINE_BEEP_RANGE); cy <= Math.ceil(y + MINE_BEEP_RANGE); cy++) {
    for (let cx = Math.floor(x - MINE_BEEP_RANGE); cx <= Math.ceil(x + MINE_BEEP_RANGE); cx++) {
      if (cellAt(cave.map, cx, cy) !== "m" || Math.hypot(cx - x, cy - y) >= MINE_BEEP_RANGE) continue;
      const index = cy * cave.map.width + cx;
      near.add(index);
      if (!player.nearMines?.has(index)) emitSound(cave, "bip-mina", { x: cx, y: cy }, player.id);
    }
  }
  player.nearMines = near;
}

// be41: chamado a cada troca de perna (meia célula andada). Toca na posição de quem anda; o alcance
// (5 células) vem do perfil do catálogo, e paredes não abafam, então dá para ouvir quem está no escuro.
export function footstep(cave: Cave, player: CavePlayer): void {
  if (player.steps % LEG_CHANGES_PER_FOOTSTEP === 0) emitSound(cave, "passo", player.exact);
}
