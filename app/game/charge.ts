import { areaCells, breakArea } from "@/app/game/area";
import { damagePlayer } from "@/app/game/health";
import { hitStructure } from "@/app/game/structures";
import type { Cave, CavePlayer, PlantedCharge } from "@/app/types/cave";

// Quanto tempo a explosão fica na caverna para a tela animar (ASM-101).
export const EXPLOSION_MS = 600;
// Dano do C4 colado (até 1 bloco): mata. Cada bloco a mais tira 20; cada C4
// extra na mesma célula soma 20 em cada anel e 1 no raio (ASM-096).
const C4_DAMAGE = 100;
const C4_STEP = 20;

let nextChargeId = 1;
let nextExplosionId = 1;

// Espaço com C4 na mão: planta na célula do jogador e gasta 1 carga.
// Quem chama confere que a arma está pronta, é `plantable` e o intervalo.
export function plant(cave: Cave, player: CavePlayer): "planted" | "no-ammo" {
  const slot = player.slots[player.selectedSlot];
  if (!slot || slot.ammo <= 0) return "no-ammo";
  slot.ammo -= 1;
  cave.charges.push({ id: nextChargeId++, ownerId: player.id, position: { ...player.position }, weapon: slot.weapon });
  return "planted";
}

// Dano do C4 em quem está a `distance` blocos (o maior entre Δx e Δy), com
// `stacked` C4 na mesma célula.
export function c4DamageAt(distance: number, stacked: number): number {
  return C4_DAMAGE + C4_STEP * (stacked - 1) - C4_STEP * Math.max(0, distance - 1);
}

// Dano de um C4 numa construção a `distance` blocos: `perCharge` (100) colado,
// 20 a menos a cada bloco além do primeiro. C4 empilhados na mesma célula
// somam: 3 juntos = 3 explosões inteiras (derrubam um muro).
export function c4StructureDamageAt(perCharge: number, distance: number, stacked: number): number {
  return stacked * Math.max(0, perCharge - C4_STEP * Math.max(0, distance - 1));
}

// Os C4 do dono agrupados por célula.
function byCell(charges: PlantedCharge[]): PlantedCharge[][] {
  const groups = new Map<string, PlantedCharge[]>();
  for (const charge of charges) {
    const key = `${charge.position.x},${charge.position.y}`;
    groups.set(key, [...(groups.get(key) ?? []), charge]);
  }
  return [...groups.values()];
}

// Tecla F: explode todos os C4 do jogador, que somem da caverna. Não gasta
// carga. Vários C4 na mesma célula viram uma explosão maior (raio + 1 por C4
// extra) e mais forte. Inimigos no raio perdem vida pela distância; aliados
// e o dono, não. Devolve quantas paredes quebraram.
export function detonate(cave: Cave, id: string, now = 0): number {
  const owner = cave.players.get(id);
  const mine = cave.charges.filter((charge) => charge.ownerId === id);
  cave.charges = cave.charges.filter((charge) => charge.ownerId !== id);

  let broken = 0;
  for (const group of byCell(mine)) {
    const { position, weapon } = group[0];
    const radius = Math.round(weapon.explosion_radius) + group.length - 1;
    // A pedra da caverna leva o dano de sempre; as construções, o dano por distância.
    broken += breakArea(cave, owner, position, "right", { ...weapon, explosion_radius: radius }, false, true);
    for (const cell of areaCells(position, radius, weapon.explosion_shape, "right")) {
      const away = Math.max(Math.abs(cell.x - position.x), Math.abs(cell.y - position.y));
      hitStructure(cave, owner, cell.x, cell.y, c4StructureDamageAt(weapon.structureDamage ?? 0, away, group.length));
    }
    cave.explosions.push({ id: nextExplosionId++, position: { ...position }, radius, at: now });

    for (const target of [...cave.players.values()]) {
      const distance = Math.max(Math.abs(target.position.x - position.x), Math.abs(target.position.y - position.y));
      if (distance > radius) continue;
      damagePlayer(cave, owner, target, c4DamageAt(distance, group.length));
    }
  }
  return broken;
}

// Tira da caverna as explosões que já terminaram. Devolve true se tirou alguma.
export function clearOldExplosions(cave: Cave, now: number): boolean {
  const before = cave.explosions.length;
  cave.explosions = cave.explosions.filter((explosion) => now - explosion.at < EXPLOSION_MS);
  return cave.explosions.length !== before;
}
