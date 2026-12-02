import type { Weapon } from "@/app/types/weapon";

export type ShopStat = { label: string; value: string };

const seconds = (ms: number) => `${(ms / 1000).toLocaleString("pt-BR")} s`;
const blocks = (n: number) => `${n.toLocaleString("pt-BR")} ${n === 1 ? "bloco" : "blocos"}`;

// Características do item para o painel da loja: só o que o item tem.
export function shopStats(weapon: Weapon): ShopStat[] {
  const stats: ShopStat[] = [];
  const add = (label: string, value: string | null) => {
    if (value !== null) stats.push({ label, value });
  };
  // Shotgun: o dano de todos os chumbos juntos, colado (mirando, entre parênteses).
  const pellets = weapon.pellets;
  const damage = weapon.playerDamage === undefined ? null : String(weapon.playerDamage);
  add("Dano em jogador", pellets ? `até ${pellets.near} (${pellets.aimedNear} mirando)` : damage);
  add("Chumbos", pellets ? String(pellets.count) : null);
  add("Giro", weapon.spin ? `${seconds(weapon.spin.ms)}, ${weapon.spin.damage ?? weapon.playerDamage ?? 0} a cada ${seconds(weapon.spin.everyMs)}` : null);
  add("Espera do giro", weapon.spin ? seconds(weapon.spin.cooldown) : null);
  add("Dano em blocos", weapon.structureDamage === undefined ? null : String(weapon.structureDamage));
  add("Área de escavação", weapon.digArea ? `${weapon.digArea.width}×${weapon.digArea.depth}` : null);
  add("Alcance", weapon.max_range > 0 && !weapon.plantable && !weapon.battery ? blocks(weapon.max_range) : null);
  add("Intervalo", weapon.cooldown > 0 ? seconds(weapon.cooldown) : null);
  add("Munição", weapon.ammo_capacity > 0 && !weapon.battery ? String(weapon.ammo_capacity) : null);
  add("Recarga", weapon.reloadMs ? seconds(weapon.reloadMs) : null);
  add("Dash", weapon.dash ? blocks(weapon.dash) : null);
  add("Dano do dash", weapon.dashPlayerDamage === undefined ? null : String(weapon.dashPlayerDamage));
  add("Espera do dash", weapon.dashCooldown ? seconds(weapon.dashCooldown) : null);
  add("Raio da explosão", weapon.explosion_enabled ? blocks(weapon.explosion_radius) : null);
  return stats;
}
