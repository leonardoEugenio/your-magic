import { clearOldExplosions } from "@/app/game/charge";
import { stepFlags } from "@/app/game/ctf";
import { stepDashes } from "@/app/game/dash";
import { stepDummies } from "@/app/game/dummy";
import { stepGraves } from "@/app/game/grave";
import { stepGroundItems } from "@/app/game/ground-items";
import { stepHealingStations } from "@/app/game/healing-station";
import { stepKnockbacks } from "@/app/game/knockback";
import { stepMiner } from "@/app/game/miner";
import { stepPotions } from "@/app/game/potion";
import { stepAutoReloads, stepProjectiles } from "@/app/game/projectile";
import { stepSpins } from "@/app/game/spin";
import { stepTurrets } from "@/app/game/turret";
import type { Cave } from "@/app/types/cave";

// Um tique da partida: avança tudo o que acontece com o tempo. Usado pelo servidor (cave-session) e pelas
// mini-partidas do tutorial do manual. `now` é lido a cada passo. Devolve true se algo mudou.
export function stepCave(cave: Cave, now: () => number): boolean {
  const flagged = stepFlags(cave, now());
  const moved = stepProjectiles(cave, now());
  const dashed = stepDashes(cave, now());
  const spun = stepSpins(cave, now());
  const pushed = stepKnockbacks(cave, now());
  const cleared = clearOldExplosions(cave, now());
  const reloaded = stepAutoReloads(cave, now());
  const mined = stepMiner(cave, now());
  const turrets = stepTurrets(cave, now());
  const grounded = stepGroundItems(cave, now());
  const healed = stepPotions(cave, now());
  const revived = stepDummies(cave, now());
  const graves = stepGraves(cave, now());
  // be61: depois de tudo o que causa dano.
  const stationHealed = stepHealingStations(cave, now());
  return flagged || moved || dashed || spun || pushed || cleared || reloaded || mined || turrets || grounded || healed || revived || graves || stationHealed;
}
