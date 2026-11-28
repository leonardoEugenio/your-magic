// Tabela de campos da arma (helpers e esquema JSON em weapon-schema.ts): fonte única dos limites, do valor do soco
// (ponto de partida de toda arma), do esquema JSON pedido à IA e dos pesos do
// piso de preço. Unidades: tempo em ms · distância em células ·
// percentual 0–100 · forças 0–10. Ver .spec/features/be05-armas-ia/design.md.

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

// "up": maior é vantagem · "down": menor é vantagem. Peso 0 = não entra no piso.
export type NumberField = {
  kind: "number";
  min: number;
  max: number;
  punch: number;
  better: "up" | "down";
  weight: number;
  integer?: boolean;
};
export type BooleanField = { kind: "boolean"; punch: boolean; weight: number };
export type EnumField = { kind: "enum"; values: readonly string[]; punch: string; weight: number };
export type TextField = { kind: "text"; minLength: number; maxLength: number; punch: string; weight: 0 };
export type EffectListField = { kind: "effectList"; maxItems: number; punch: readonly Effect[]; weight: number };

export type WeaponField = NumberField | BooleanField | EnumField | TextField | EffectListField;

const num = (
  min: number,
  max: number,
  punch: number,
  better: "up" | "down",
  weight: number,
  integer = false,
): NumberField => ({ kind: "number", min, max, punch, better, weight, integer });
const bool = (weight: number): BooleanField => ({ kind: "boolean", punch: false, weight });
const text = (minLength: number, maxLength: number, punch: string): TextField => ({
  kind: "text",
  minLength,
  maxLength,
  punch,
  weight: 0,
});
const effect = (weight: number): EnumField => ({ kind: "enum", values: EFFECTS, punch: "nenhum", weight });

export const WEAPON_FIELDS = {
  // 1. Básicas
  name: text(1, 40, "soco"),
  description: text(0, 200, "Um soco."),
  weapon_type: { kind: "enum", values: WEAPON_TYPES, punch: "corpo_a_corpo", weight: 2 } as EnumField,
  damage: num(0, 100, 1, "up", 20),
  critical_chance: num(0, 100, 0, "up", 5),
  critical_multiplier: num(1, 5, 1, "up", 5),
  attack_speed: num(0.1, 3, 1, "up", 5),
  cooldown: num(50, 10000, 100, "down", 5, true),
  cast_time: num(0, 5000, 0, "down", 0, true),
  charge_time: num(0, 5000, 0, "down", 0, true),
  duration: num(0, 10000, 0, "up", 2, true),
  resource_cost: num(0, 100, 0, "down", 0),

  // 2. Movimento e trajetória
  projectile_speed: num(0, 30, 0, "up", 3),
  projectile_acceleration: num(0, 20, 0, "up", 1),
  projectile_deceleration: num(0, 20, 0, "up", 0),
  max_range: num(1, 10, 1, "up", 15, true),
  trajectory: { kind: "enum", values: TRAJECTORIES, punch: "reta", weight: 1 } as EnumField,
  homing: bool(5),
  homing_strength: num(0, 1, 0, "up", 3),
  piercing: bool(4),
  max_pierce_targets: num(0, 10, 0, "up", 4, true),
  ricochet: bool(2),
  max_bounces: num(0, 10, 0, "up", 2, true),
  return_to_owner: bool(1),
  split_count: num(0, 8, 0, "up", 5, true),
  spread_angle: num(0, 180, 0, "up", 1),
  steering: bool(3),

  // 3. Impacto e força
  knockback: bool(2),
  knockback_distance: num(0, 5, 0, "up", 3),
  knockback_duration: num(0, 2000, 0, "up", 1, true),
  attraction: bool(2),
  attraction_radius: num(0, 5, 0, "up", 3),
  attraction_force: num(0, 10, 0, "up", 2),
  stun_duration: num(0, 3000, 0, "up", 8, true),
  interrupt: bool(3),
  impact_radius: num(0, 5, 0, "up", 6),
  armor_break: num(0, 100, 0, "up", 3),
  penetration: num(0, 100, 0, "up", 3),

  // 4. Explosão
  explosion_enabled: bool(5),
  explosion_radius: num(0, 5, 0, "up", 8),
  explosion_damage: num(0, 100, 0, "up", 10),
  explosion_shape: { kind: "enum", values: EXPLOSION_SHAPES, punch: "circulo", weight: 0 } as EnumField,
  explosion_delay: num(0, 5000, 0, "down", 0, true),
  explosion_duration: num(0, 5000, 0, "up", 2, true),
  damage_falloff: num(0, 100, 0, "down", 0),
  chain_reaction: bool(3),
  chain_radius: num(0, 5, 0, "up", 2),
  max_chain_count: num(0, 5, 0, "up", 3, true),
  shockwave: bool(2),
  shockwave_force: num(0, 10, 0, "up", 2),
  secondary_explosions: num(0, 5, 0, "up", 4, true),

  // 5. Efeitos de status
  poison_damage: num(0, 20, 0, "up", 4),
  poison_duration: num(0, 10000, 0, "up", 2, true),
  burn_damage: num(0, 20, 0, "up", 4),
  burn_duration: num(0, 10000, 0, "up", 2, true),
  freeze_intensity: num(0, 100, 0, "up", 3),
  freeze_duration: num(0, 5000, 0, "up", 4, true),
  slow_percentage: num(0, 90, 0, "up", 3),
  slow_duration: num(0, 10000, 0, "up", 2, true),
  blindness_duration: num(0, 5000, 0, "up", 4, true),
  paralysis_duration: num(0, 3000, 0, "up", 6, true),
  confusion_duration: num(0, 5000, 0, "up", 4, true),
  bleed_damage: num(0, 20, 0, "up", 4),
  bleed_duration: num(0, 10000, 0, "up", 2, true),
  weakness_percentage: num(0, 90, 0, "up", 3),
  vulnerability_percentage: num(0, 100, 0, "up", 3),

  // 6. Alvos e projéteis
  target_count: num(1, 10, 1, "up", 5, true),
  target_radius: num(0, 5, 0, "up", 3),
  target_priority: { kind: "enum", values: TARGET_PRIORITIES, punch: "mais_proximo", weight: 1 } as EnumField,
  friendly_fire: bool(0),
  self_damage: bool(0),
  projectile_collision: bool(1),
  projectile_destruction: bool(3),
  collision_size: num(0.1, 3, 1, "up", 2),
  hitbox_size: num(0.1, 3, 1, "up", 3),
  hit_limit: num(1, 10, 1, "up", 3, true),

  // 7. Efeitos especiais
  lifesteal_percentage: num(0, 100, 0, "up", 6),
  damage_over_time: num(0, 20, 0, "up", 4),
  damage_over_time_duration: num(0, 10000, 0, "up", 2, true),
  chain_lightning: bool(3),
  chain_count: num(0, 10, 0, "up", 4, true),
  pull_force: num(0, 10, 0, "up", 2),
  push_force: num(0, 10, 0, "up", 2),
  bounce_force: num(0, 10, 0, "up", 1),

  // 8. Comportamento e ativação
  activation_type: { kind: "enum", values: ACTIVATION_TYPES, punch: "golpe", weight: 0 } as EnumField,
  activation_condition: text(0, 100, ""),
  trigger_on_hit: effect(3),
  trigger_on_kill: effect(2),
  trigger_on_collision: effect(2),
  effect_sequence: { kind: "effectList", maxItems: 5, punch: [], weight: 1 } as EffectListField,
  effect_delay: num(0, 5000, 0, "down", 0, true),
  effect_probability: num(0, 100, 0, "up", 2),
  effect_repeat: num(0, 5, 0, "up", 2, true),
  effect_stacking: bool(2),
  effect_duration: num(0, 10000, 0, "up", 2, true),

  // 9. Munição (só armas de distância, be08): tiros por carga e custo da recarga (R).
  ammo_capacity: num(0, 50, 0, "up", 3, true),
  ammo_cost: num(0, 50, 0, "down", 0, true),
} satisfies Record<string, WeaponField>;

export type WeaponFieldName = keyof typeof WEAPON_FIELDS;
