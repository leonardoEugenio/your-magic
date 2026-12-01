import type { Team } from "@/app/types/room";
import type { TurretState, TurretStats, TurretType } from "@/app/types/turret";
import { STARTING_PUNCH } from "@/app/types/cave";
import type { ShopItem } from "@/app/types/shop";
import type { Weapon } from "@/app/types/weapon";

// Catálogo de torretas (be39): os nove parâmetros de cada uma. As contas ficam em
// app/game/turret.ts; uma torreta nova muda só os números aqui.
export const TURRETS: Record<TurretType, TurretStats> = {
  torreta: {
    range: 8,
    waitMs: 1000,
    damage: 8,
    burst: 4,
    spread: 8,
    cadenceMs: 150,
    hitRate: 0.75,
    acquireMs: 200,
    rotationSpeed: 180,
    cost: { matter: 100, industrial: 20 },
    startAmmo: 50,
    maxAmmo: 200,
    reload: { amount: 50, matter: 25, industrial: 5 },
  },
};

// Torreta recém-colocada: com a munição inicial e o cano virado para o lado do inimigo.
export function newTurret(kind: TurretType, team: Team): TurretState {
  return { kind, ammo: TURRETS[kind].startAmmo, angle: team === "vermelho" ? 0 : 180, burstLeft: 0, nextShotAt: 0, nextBurstAt: 0 };
}

const TURRET = TURRETS.torreta;

// O que a loja vende (somado em app/game/shop.ts, como as armaduras): o preço e o que ela mostra
// (alcance e dano por tiro). Não se ataca com ela na mão: sem intervalo nem munição na barra.
const turretWeapon: Weapon = {
  ...STARTING_PUNCH,
  name: "Torreta",
  description: `Clique na base para colocar: atira sozinha no inimigo vivo mais perto, até ${TURRET.range} células (${TURRET.damage} de dano por tiro, rajadas de ${TURRET.burst} tiros e ${TURRET.waitMs / 1000} s de espera). Nasce com ${TURRET.startAmmo} tiros; F perto dela recarrega ${TURRET.reload.amount} por ${TURRET.reload.matter} de matéria + ${TURRET.reload.industrial} industrial.`,
  price: TURRET.cost.matter,
  industrialPrice: TURRET.cost.industrial,
  turret: "torreta" as const,
  max_range: TURRET.range,
  playerDamage: TURRET.damage,
  cooldown: 0,
  ammo_capacity: 0,
};

export const TURRET_ITEMS: readonly ShopItem[] = [{ id: "torreta", category: "mundo", weapon: turretWeapon }];
