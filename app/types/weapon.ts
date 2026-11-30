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
// `plantable` (C4 da loja, be14): Espaço planta o explosivo em vez de disparar.
// be15 — `playerDamage`: dano em jogador (sem ele vale `damage`; o dano em
// parede continua sendo `damage`) · `dash`: células que o boneco avança no
// golpe · `reloadMs`: tempo da recarga (sem disparar até ela terminar) ·
// `autoReload` (Arco): a carga acabou, recarrega sozinha em `reloadMs`,
// cobrando `ammo_cost` pontos de matéria · `structureDamage`: dano em
// construções (muro, portão, casa); sem ele vale metade do dano em parede.
// be17 — `dashWidth`: largura (em células) da faixa de dano no fim do dash
// (sem ele = 1) · `digArea`: área quebrada à frente num golpe (Picareta,
// `width` × `depth` células) · `matterCap`: pontos de matéria máximos por golpe.
// be22 — `projectileWidth`: largura do tiro em células (sem ela = 0,35; de 0,2 a 1).
// Dash com duração (app/game/dash.ts): `dash` é a distância máxima em células,
// `dashMs` a duração, `dashSpeed` a velocidade em células/s (sem ela =
// distância ÷ duração), `dashKnockback` quantas células empurra quem é atingido,
// `dashPierce` quantos inimigos atravessa, `dashHitsPerEnemy` quantos golpes cada
// inimigo pode levar num dash (sem ele = 1) e `dashEffect` o desenho do rastro.
export type Weapon = WeaponSpec & {
  price: number;
  plantable?: boolean;
  playerDamage?: number;
  dash?: number;
  reloadMs?: number;
  autoReload?: boolean;
  structureDamage?: number;
  dashWidth?: number;
  digArea?: { width: number; depth: number };
  matterCap?: number;
  projectileWidth?: number;
  dashMs?: number;
  dashSpeed?: number;
  dashKnockback?: number;
  dashPierce?: number;
  dashHitsPerEnemy?: number;
  dashEffect?: "raio";
  // Espera (ms) entre um dash e o próximo; o golpe normal não depende dela.
  dashCooldown?: number;
  // Preço em material industrial (a bateria) e "é a bateria": Espaço perto da
  // mineradora a encaixa, e ela some do inventário.
  industrialPrice?: number;
  battery?: boolean;
  // Material industrial cobrado na recarga, além de `ammo_cost` (C4, be32).
  ammoIndustrialCost?: number;
};

// Um espaço ocupado da barra. Fica pronta quando `progress` chega a `weapon.price`.
// `ammo`: tiros na carga (só armas de distância; corpo a corpo fica em 0).
// `reloadAt`: quando termina a recarga automática em andamento (Arco, be15).
export type WeaponSlot = { weapon: Weapon; progress: number; ammo: number; reloadAt?: number };

export type SlotStatus = "pronta" | "construindo";

// O que a barra mostra de cada espaço ocupado.
export type SlotView = {
  name: string;
  weaponType: WeaponType;
  description: string;
  price: number;
  progress: number;
  status: SlotStatus;
  // Munição (null para soco e corpo a corpo): tiros, tiros por carga, custo da recarga.
  ammo: number | null;
  ammoCapacity: number | null;
  ammoCost: number | null;
  // Material industrial da recarga (be32); 0 quando a arma não cobra.
  ammoIndustrialCost?: number;
};

// Armas de distância soltam projétil e gastam munição; corpo a corpo, não.
export function isRanged(weapon: Pick<WeaponSpec, "weapon_type">): boolean {
  return weapon.weapon_type !== "corpo_a_corpo";
}

export function isReady(slot: WeaponSlot): boolean {
  return slot.progress >= slot.weapon.price;
}
