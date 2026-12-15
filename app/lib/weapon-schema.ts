// Helpers da tabela de campos (weapon-fields.ts): os valores do soco.
import { WEAPON_FIELDS, type WeaponField, type WeaponFieldName } from "@/app/lib/weapon-fields";

export * from "@/app/lib/weapon-fields";

// Valores do soco para todos os campos (ponto de partida de toda arma).
export function punchValues(): Record<WeaponFieldName, unknown> {
  const values = {} as Record<WeaponFieldName, unknown>;
  for (const [name, field] of Object.entries(WEAPON_FIELDS) as [WeaponFieldName, WeaponField][]) {
    values[name] = field.kind === "effectList" ? [...field.punch] : field.punch;
  }
  return values;
}
