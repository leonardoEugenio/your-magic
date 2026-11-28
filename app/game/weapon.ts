import { z } from "zod";
import {
  EFFECTS,
  PRICE_MAX,
  PRICE_MIN,
  WEAPON_FIELDS,
  type NumberField,
  type WeaponField,
  type WeaponFieldName,
} from "@/app/lib/weapon-schema";
import { isRanged, type Weapon, type WeaponSpec } from "@/app/types/weapon";

export const UNNAMED_WEAPON = "Arma sem nome";

const rawObjectSchema = z.record(z.string(), z.unknown()).catch({});
const finiteNumber = z.number().finite();
const effectSchema = z.enum(EFFECTS);

const fieldEntries = Object.entries(WEAPON_FIELDS) as [WeaponFieldName, WeaponField][];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampNumber(field: NumberField, value: number): number {
  const clamped = clamp(value, field.min, field.max);
  return field.integer ? Math.round(clamped) : clamped;
}

// Um campo da IA dentro das regras: número preso ao limite, texto cortado,
// enum desconhecido / tipo errado / ausente = valor do soco.
function normalizeField(field: WeaponField, raw: unknown): unknown {
  switch (field.kind) {
    case "number": {
      const parsed = finiteNumber.safeParse(raw);
      return parsed.success ? clampNumber(field, parsed.data) : field.punch;
    }
    case "boolean":
      return typeof raw === "boolean" ? raw : field.punch;
    case "enum":
      return typeof raw === "string" && field.values.includes(raw) ? raw : field.punch;
    case "text": {
      const text = typeof raw === "string" ? raw.trim().slice(0, field.maxLength) : field.punch;
      return text.length >= field.minLength ? text : field.punch;
    }
    case "effectList": {
      const items = Array.isArray(raw) ? raw : [];
      return items
        .filter((item) => effectSchema.safeParse(item).success)
        .slice(0, field.maxItems);
    }
  }
}

// Quanto o valor se afasta do soco no sentido bom, de 0 a 1.
function advantage(field: WeaponField, value: unknown): number {
  switch (field.kind) {
    case "number": {
      const range = field.better === "up" ? field.max - field.punch : field.punch - field.min;
      if (range <= 0) return 0;
      const gain = field.better === "up" ? (value as number) - field.punch : field.punch - (value as number);
      return clamp(gain / range, 0, 1);
    }
    case "boolean":
      return value === true && !field.punch ? 1 : 0;
    case "enum":
      return value !== field.punch ? 1 : 0;
    case "text":
      return 0;
    case "effectList":
      // Cada efeito da sequência conta como uma vantagem.
      return (value as string[]).filter((effect) => effect !== "nenhum").length;
  }
}

// Piso de preço do servidor: 1 + ceil(Σ peso × vantagem). O soco tem piso 1.
export function priceFloor(spec: WeaponSpec): number {
  let total = 0;
  for (const [name, field] of fieldEntries) total += field.weight * advantage(field, spec[name]);
  // Descarta resíduo de ponto flutuante (ex.: 3.0000000000000004 não vira 4).
  return 1 + Math.ceil(Number(total.toFixed(6)));
}

// Arma de distância precisa de pelo menos 1 tiro por carga e recarga de pelo menos 1 ponto.
// Corpo a corpo mantém o que a tabela deu (normalmente 0).
function ensureAmmo(weapon: WeaponSpec): WeaponSpec {
  if (!isRanged(weapon)) return weapon;
  return {
    ...weapon,
    ammo_capacity: Math.max(1, weapon.ammo_capacity),
    ammo_cost: Math.max(1, weapon.ammo_cost),
  };
}

// Monta a arma a partir da resposta da IA, sempre válida e dentro das regras.
// Preço cobrado = maior entre o sugerido pela IA e o piso do servidor.
export function normalizeWeapon(raw: unknown): Weapon {
  const source = rawObjectSchema.parse(raw);
  const spec = {} as Record<WeaponFieldName, unknown>;
  for (const [name, field] of fieldEntries) spec[name] = normalizeField(field, source[name]);
  if (typeof source.name !== "string" || !source.name.trim()) spec.name = UNNAMED_WEAPON;

  // A munição é ajustada antes do piso, para o preço contar a carga final.
  const weapon = ensureAmmo(spec as WeaponSpec);
  const floor = priceFloor(weapon);
  const suggested = finiteNumber.safeParse(source.price);
  const aiPrice = suggested.success ? Math.ceil(clamp(suggested.data, PRICE_MIN, PRICE_MAX)) : PRICE_MIN;
  return { ...weapon, price: Math.max(aiPrice, floor) };
}
