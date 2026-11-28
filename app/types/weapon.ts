import type {
  BooleanField,
  Effect,
  EffectListField,
  NumberField,
  WEAPON_FIELDS,
  WEAPON_TYPES,
  WeaponFieldName,
} from "@/app/lib/weapon-schema";

export type WeaponType = (typeof WEAPON_TYPES)[number];

type FieldValue<F> = F extends NumberField
  ? number
  : F extends BooleanField
    ? boolean
    : F extends EffectListField
      ? Effect[]
      : string;

// Todos os parâmetros da arma, já dentro dos limites (ver WEAPON_FIELDS).
export type WeaponSpec = { [K in WeaponFieldName]: FieldValue<(typeof WEAPON_FIELDS)[K]> } & {
  weapon_type: WeaponType;
};

// Arma montada pelo servidor: parâmetros + preço cobrado (o soco custa 0).
export type Weapon = WeaponSpec & { price: number };

// Um espaço ocupado da barra. Fica pronta quando `progress` chega a `weapon.price`.
export type WeaponSlot = { weapon: Weapon; progress: number };

export type SlotStatus = "pronta" | "construindo";

// O que a barra mostra de cada espaço ocupado.
export type SlotView = {
  name: string;
  weaponType: WeaponType;
  description: string;
  price: number;
  progress: number;
  status: SlotStatus;
};

export function isReady(slot: WeaponSlot): boolean {
  return slot.progress >= slot.weapon.price;
}
