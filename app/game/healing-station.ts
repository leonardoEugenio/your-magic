import { maxHealthOf } from "@/app/game/armor";
import { HEALING_STATION } from "@/app/game/base-buildings";
import { inRoom } from "@/app/game/house-area";
import { emitSound } from "@/app/game/sound";
import type { VisibleStation } from "@/app/types/base-building";
import type { Cave, CavePlayer } from "@/app/types/cave";

// Estação de cura (be61): consertada, cura o time dentro do cômodo da própria casa. Lógica pura.

// Está no cômodo da própria casa, com a estação pronta, ferido e sem dano recente?
function canHeal(cave: Cave, player: CavePlayer, now: number): boolean {
  if (player.dead || player.floor !== 0 || player.health >= maxHealthOf(player)) return false;
  if (now < (player.noHealUntil ?? 0)) return false;
  if (!cave.stations.some((station) => station.team === player.team && station.built)) return false;
  return cave.houses.some((house) => house.team === player.team && inRoom(house, player.position.x, player.position.y));
}

// A cada tique: um pulso de cura para quem já esperou `everyMs` podendo se curar. Devolve true se curou.
export function stepHealingStations(cave: Cave, now: number): boolean {
  let healed = false;
  for (const player of cave.players.values()) {
    // O dano só deixa a marca (health.ts); o relógio da espera é o da partida.
    if (player.hurt) {
      player.hurt = undefined;
      player.noHealUntil = now + HEALING_STATION.delayAfterDamageMs;
    }
    if (!canHeal(cave, player, now)) {
      player.nextHealAt = undefined;
      continue;
    }
    player.nextHealAt ??= now + HEALING_STATION.everyMs;
    if (now < player.nextHealAt) continue;
    player.nextHealAt = now + HEALING_STATION.everyMs;
    player.health = Math.min(maxHealthOf(player), player.health + HEALING_STATION.amount);
    player.heals = (player.heals ?? 0) + 1;
    emitSound(cave, "cura-bolhas", player.exact);
    healed = true;
  }
  return healed;
}

// As estações à vista, em coordenadas da view (a mesma regra das construções: `sight` é a visão
// de fora da janela, quando se mira com luneta).
export function stationsView(cave: Cave, originX: number, originY: number, rows: string[], all = false, sight: string[] | 0 = 0): { stations?: VisibleStation[] } {
  const stations = cave.stations.flatMap(({ team, at, built }) => {
    const x = at.x - originX;
    const y = at.y - originY;
    const shown = rows[y]?.[x] ?? (sight ? sight[at.y]?.[at.x] : undefined);
    return all || (shown !== undefined && shown !== " ") ? [{ x, y, team, built }] : [];
  });
  return stations.length > 0 ? { stations } : {};
}
