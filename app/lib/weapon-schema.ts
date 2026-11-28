// Helpers da tabela de campos (weapon-fields.ts): valores do soco e o esquema
// JSON da resposta da IA, gerado da mesma tabela que os limites.
import { EFFECTS, WEAPON_FIELDS, type WeaponField, type WeaponFieldName } from "@/app/lib/weapon-fields";

export * from "@/app/lib/weapon-fields";

// Preço sugerido pela IA; o cobrado é o maior entre ele e o piso do servidor.
export const PRICE_MIN = 1;
export const PRICE_MAX = 999;

// Prompt do jogador: só descrição, nunca regra.
export const PROMPT_MIN_LENGTH = 3;
export const PROMPT_MAX_LENGTH = 300;

// Valores do soco para todos os campos (ponto de partida de toda arma).
export function punchValues(): Record<WeaponFieldName, unknown> {
  const values = {} as Record<WeaponFieldName, unknown>;
  for (const [name, field] of Object.entries(WEAPON_FIELDS) as [WeaponFieldName, WeaponField][]) {
    values[name] = field.kind === "effectList" ? [...field.punch] : field.punch;
  }
  return values;
}

function fieldJsonSchema(field: WeaponField): Record<string, unknown> {
  switch (field.kind) {
    case "number":
      return { type: field.integer ? "integer" : "number", minimum: field.min, maximum: field.max };
    case "boolean":
      return { type: "boolean" };
    case "enum":
      return { type: "string", enum: [...field.values] };
    case "text":
      return { type: "string", minLength: field.minLength, maxLength: field.maxLength };
    case "effectList":
      return { type: "array", items: { type: "string", enum: [...EFFECTS] }, maxItems: field.maxItems };
  }
}

// Esquema JSON da resposta da IA: todos os campos + o preço sugerido.
export function weaponResponseJsonSchema(): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  for (const [name, field] of Object.entries(WEAPON_FIELDS) as [WeaponFieldName, WeaponField][]) {
    properties[name] = fieldJsonSchema(field);
  }
  properties.price = { type: "integer", minimum: PRICE_MIN, maximum: PRICE_MAX };
  return { type: "object", properties, required: Object.keys(properties) };
}
