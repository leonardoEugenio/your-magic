// Tabela de campos da arma (helpers em weapon-schema.ts): fonte única dos limites e do valor do soco
// (ponto de partida de toda arma). Unidades: tempo em ms · distância em células ·
// percentual 0–100 · forças 0–10.

export const WEAPON_TYPES = ["corpo_a_corpo", "projetil", "explosiva", "raio", "area"] as const;
export const TRAJECTORIES = ["reta", "curva", "espiral"] as const;
export const EXPLOSION_SHAPES = ["circulo", "quadrado", "cone"] as const;
export const TARGET_PRIORITIES = ["mais_proximo", "menor_vida", "maior_vida", "aleatorio"] as const;
export const ACTIVATION_TYPES = ["golpe", "disparo", "contato", "carregamento"] as const;
export const EFFECTS = [
  "nenhum", "veneno", "queimadura", "congelamento", "lentidao", "cegueira",
  "paralisia", "confusao", "sangramento", "explosao", "empurrao", "atracao",
] as const;

export type Effect = (typeof EFFECTS)[number];

export type NumberField = {
  kind: "number";
  min: number;
  max: number;
  punch: number;
  integer?: boolean;
};
export type BooleanField = { kind: "boolean"; punch: boolean };
export type EnumField = { kind: "enum"; values: readonly string[]; punch: string };
export type TextField = { kind: "text"; minLength: number; maxLength: number; punch: string };
export type EffectListField = { kind: "effectList"; maxItems: number; punch: readonly Effect[] };

export type WeaponField = NumberField | BooleanField | EnumField | TextField | EffectListField;

const num = (min: number, max: number, punch: number, integer = false): NumberField => ({ kind: "number", min, max, punch, integer });
const bool = (): BooleanField => ({ kind: "boolean", punch: false });
const text = (minLength: number, maxLength: number, punch: string): TextField => ({
  kind: "text",
  minLength,
  maxLength,
  punch,
});
const effect = (): EnumField => ({ kind: "enum", values: EFFECTS, punch: "nenhum" });

export const WEAPON_FIELDS = {
  // 1. Básicas
  name: text(1, 40, "soco"),
  description: text(0, 200, "Um soco."),
  weapon_type: { kind: "enum", values: WEAPON_TYPES, punch: "corpo_a_corpo" } as EnumField,
  damage: num(0, 100, 1),
  critical_chance: num(0, 100, 0),
  critical_multiplier: num(1, 5, 1),
  attack_speed: num(0.1, 3, 1),
  cooldown: num(50, 10000, 100, true),
  cast_time: num(0, 5000, 0, true),
  charge_time: num(0, 5000, 0, true),
  duration: num(0, 10000, 0, true),
  resource_cost: num(0, 100, 0),

  // 2. Movimento e trajetória
  projectile_speed: num(0, 30, 0),
  projectile_acceleration: num(0, 20, 0),
  projectile_deceleration: num(0, 20, 0),
  max_range: num(1, 10, 1, true),
  trajectory: { kind: "enum", values: TRAJECTORIES, punch: "reta" } as EnumField,
  homing: bool(),
  homing_strength: num(0, 1, 0),
  piercing: bool(),
  max_pierce_targets: num(0, 10, 0, true),
  ricochet: bool(),
  max_bounces: num(0, 10, 0, true),
  return_to_owner: bool(),
  split_count: num(0, 8, 0, true),
  spread_angle: num(0, 180, 0),
  steering: bool(),

  // 3. Impacto e força
  knockback: bool(),
  knockback_distance: num(0, 5, 0),
  knockback_duration: num(0, 2000, 0, true),
  attraction: bool(),
  attraction_radius: num(0, 5, 0),
  attraction_force: num(0, 10, 0),
  stun_duration: num(0, 3000, 0, true),
  interrupt: bool(),
  impact_radius: num(0, 5, 0),
  armor_break: num(0, 100, 0),
  penetration: num(0, 100, 0),

  // 4. Explosão
  explosion_enabled: bool(),
  explosion_radius: num(0, 5, 0),
  explosion_damage: num(0, 100, 0),
  explosion_shape: { kind: "enum", values: EXPLOSION_SHAPES, punch: "circulo" } as EnumField,
  explosion_delay: num(0, 5000, 0, true),
  explosion_duration: num(0, 5000, 0, true),
  damage_falloff: num(0, 100, 0),
  chain_reaction: bool(),
  chain_radius: num(0, 5, 0),
  max_chain_count: num(0, 5, 0, true),
  shockwave: bool(),
  shockwave_force: num(0, 10, 0),
  secondary_explosions: num(0, 5, 0, true),

  // 5. Efeitos de status
  poison_damage: num(0, 20, 0),
  poison_duration: num(0, 10000, 0, true),
  burn_damage: num(0, 20, 0),
  burn_duration: num(0, 10000, 0, true),
  freeze_intensity: num(0, 100, 0),
  freeze_duration: num(0, 5000, 0, true),
  slow_percentage: num(0, 90, 0),
  slow_duration: num(0, 10000, 0, true),
  blindness_duration: num(0, 5000, 0, true),
  paralysis_duration: num(0, 3000, 0, true),
  confusion_duration: num(0, 5000, 0, true),
  bleed_damage: num(0, 20, 0),
  bleed_duration: num(0, 10000, 0, true),
  weakness_percentage: num(0, 90, 0),
  vulnerability_percentage: num(0, 100, 0),

  // 6. Alvos e projéteis
  target_count: num(1, 10, 1, true),
  target_radius: num(0, 5, 0),
  target_priority: { kind: "enum", values: TARGET_PRIORITIES, punch: "mais_proximo" } as EnumField,
  friendly_fire: bool(),
  self_damage: bool(),
  projectile_collision: bool(),
  projectile_destruction: bool(),
  collision_size: num(0.1, 3, 1),
  hitbox_size: num(0.1, 3, 1),
  hit_limit: num(1, 10, 1, true),

  // 7. Efeitos especiais
  lifesteal_percentage: num(0, 100, 0),
  damage_over_time: num(0, 20, 0),
  damage_over_time_duration: num(0, 10000, 0, true),
  chain_lightning: bool(),
  chain_count: num(0, 10, 0, true),
  pull_force: num(0, 10, 0),
  push_force: num(0, 10, 0),
  bounce_force: num(0, 10, 0),

  // 8. Comportamento e ativação
  activation_type: { kind: "enum", values: ACTIVATION_TYPES, punch: "golpe" } as EnumField,
  activation_condition: text(0, 100, ""),
  trigger_on_hit: effect(),
  trigger_on_kill: effect(),
  trigger_on_collision: effect(),
  effect_sequence: { kind: "effectList", maxItems: 5, punch: [] } as EffectListField,
  effect_delay: num(0, 5000, 0, true),
  effect_probability: num(0, 100, 0),
  effect_repeat: num(0, 5, 0, true),
  effect_stacking: bool(),
  effect_duration: num(0, 10000, 0, true),

  // 9. Munição (só armas de distância, be08): tiros por carga e custo da recarga (R).
  ammo_capacity: num(0, 50, 0, true),
  ammo_cost: num(0, 50, 0, true),
} satisfies Record<string, WeaponField>;

export type WeaponFieldName = keyof typeof WEAPON_FIELDS;
