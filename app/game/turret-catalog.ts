import type { Team } from "@/app/types/room";
import type { TurretState, TurretStats, TurretType } from "@/app/types/turret";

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
