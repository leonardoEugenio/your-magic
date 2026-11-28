import { breakArea } from "@/app/game/area";
import type { Cave, CavePlayer } from "@/app/types/cave";

let nextChargeId = 1;

// Espaço com C4 na mão: planta na célula do jogador e gasta 1 carga.
// Quem chama confere que a arma está pronta, é `plantable` e o intervalo.
export function plant(cave: Cave, player: CavePlayer): "planted" | "no-ammo" {
  const slot = player.slots[player.selectedSlot];
  if (!slot || slot.ammo <= 0) return "no-ammo";
  slot.ammo -= 1;
  cave.charges.push({ id: nextChargeId++, ownerId: player.id, position: { ...player.position }, weapon: slot.weapon });
  return "planted";
}

// Tecla F: explode todos os C4 do jogador (só a explosão, sem parede atingida),
// que somem da caverna. Não gasta carga. Devolve quantas paredes quebraram.
export function detonate(cave: Cave, id: string): number {
  const owner = cave.players.get(id);
  const mine = cave.charges.filter((charge) => charge.ownerId === id);
  cave.charges = cave.charges.filter((charge) => charge.ownerId !== id);

  let broken = 0;
  for (const charge of mine) {
    broken += breakArea(cave, owner, charge.position, "right", charge.weapon, false);
  }
  return broken;
}
