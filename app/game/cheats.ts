import { type CavePlayer, MAX_HEALTH } from "@/app/types/cave";
import { CHEAT_IDS, type CheatId } from "@/app/types/cheats";

// Cheats de teste: só existem em desenvolvimento. Num servidor de produção
// nenhum deles liga e a mensagem é ignorada.

export const cheatsAllowed = () => process.env.NODE_ENV !== "production";

// "Infinito" é um saldo enorme que se repõe sozinho (a cada mensagem do jogador).
export const INFINITE = 99_999;

export function cheatOn(player: CavePlayer | undefined, id: CheatId): boolean {
  return player?.cheats?.[id] === true && cheatsAllowed();
}

export function enabledCheats(player: CavePlayer): CheatId[] {
  return CHEAT_IDS.filter((id) => cheatOn(player, id));
}

// Repõe os saldos "infinitos" e a vida.
export function topUp(player: CavePlayer | undefined): void {
  if (!player) return;
  if (cheatOn(player, "infinitePoints") && player.points < INFINITE) player.points = INFINITE;
  if (cheatOn(player, "infiniteIndustrial") && player.industrial < INFINITE) player.industrial = INFINITE;
  if (cheatOn(player, "godMode")) player.health = MAX_HEALTH;
}

// Liga ou desliga. Devolve true se mudou.
export function setCheat(player: CavePlayer, id: CheatId, on: boolean): boolean {
  if (!cheatsAllowed() || (player.cheats?.[id] ?? false) === on) return false;
  player.cheats = { ...player.cheats, [id]: on };
  topUp(player);
  return true;
}
