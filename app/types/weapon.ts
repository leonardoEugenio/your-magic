import type {
  BooleanField,
  Effect,
  EffectListField,
  NumberField,
  WEAPON_FIELDS,
  WEAPON_TYPES,
  WeaponFieldName,
} from "@/app/lib/weapon-schema";
import type { AmmoKind } from "@/app/types/resources";
import type { ShopItemId } from "@/app/types/shop";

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
// Mira com o botão direito (luneta): `cells` = quanto a tela se afasta, em
// células a mais de cada lado (negativo aproxima: a shotgun perde visão mirando) · `laser`: o traço amarelo que só quem mira vê
// ("longo", na sniper, vai até onde o tiro chega; "nenhum" na pistola e no binóculo).
// `zoomMs`: quanto a tela leva para se afastar (sem ele, o padrão de app/lib/cave-layout.ts).
export type Scope = { cells: number; laser: "longo" | "nenhum"; zoomMs?: number };

// Giro do machado (botão direito): dura `ms`, fere a cada `everyMs` quem estiver a até
// `range` células, e só começa de novo `cooldown` ms depois do começo do anterior.
// be46 — `damage`: dano de cada golpe do giro (sem ele vale o dano do golpe normal).
export type Spin = { ms: number; everyMs: number; range: number; cooldown: number; damage?: number };

// Chumbos da shotgun: `count` tiros de uma vez num leque de `spread` graus. O dano
// de todos juntos cai com a distância: `near` colado, `far` no fim do alcance, e
// `aimedNear` colado mirando (botão direito). `push`: quantas células o disparo empurra quem
// acerta (uma vez por inimigo, não por chumbo).
export type Pellets = { count: number; spread: number; aimedSpread: number; near: number; aimedNear: number; far: number; push: number };

// Arco: segurar o clique puxa a corda. Cada nível vale a partir de `ms` segurando e
// multiplica o alcance (`range`) e a velocidade (`speed`) da flecha. O dano não muda.
export type DrawLevel = { ms: number; range: number; speed: number };

// Armadura (be37): os parâmetros que valem enquanto ela está no espaço de armadura.
// Porcentagens de 0 a 100 (`speed` vai de -100 a 100: −5 anda 95% do normal).
// `durability`: quanto dano ela segura antes de quebrar; sem ela, não quebra.
// `look`: o corpo do boneco que veste (folha personagens/armadura-<look>-<time>).
export const ARMOR_LOOKS = ["leve", "media", "pesada"] as const;
export type ArmorLook = (typeof ARMOR_LOOKS)[number];
export type ArmorStats = {
  look: ArmorLook;
  absorption: number;
  extraHealth: number;
  speed: number;
  knockbackResistance: number;
  projectileResistance: number;
  explosionResistance: number;
  durability?: number;
};

// Poção (be40): `health` é a vida que cura (até o máximo), `applyMs` quanto a aplicação
// demora e `speedGain`/`damageGain` os ganhos de velocidade e de dano (em 0 nas poções de
// vida; o efeito deles ainda não existe, ASM-287).
export type PotionStats = { health: number; applyMs: number; speedGain: number; damageGain: number };

export type Weapon = WeaponSpec & {
  price: number;
  // É poção (be40): o clique bebe, F cura o aliado colado; usada, some do espaço.
  potion?: PotionStats;
  // É armadura: só ela vai no espaço de armadura do inventário (be37).
  armor?: ArmorStats;
  draw?: DrawLevel[];
  scope?: Scope;
  spin?: Spin;
  pellets?: Pellets;
  // be48: até quantos graus para cada lado a bala sai da mira quando o jogador atira sem mirar ou andando.
  inaccuracy?: number;
  plantable?: boolean;
  playerDamage?: number;
  dash?: number;
  // be46: dano em jogador do dash (sem ele vale o do golpe normal).
  dashPlayerDamage?: number;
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
  // Munição que a recarga (R) gasta, uma por tiro: leve (pistola), média (shotgun) ou pesada (sniper).
  // Sem ela (arco, C4), a recarga continua custando `ammo_cost` de materiais.
  ammoType?: AmmoKind;
};

// Um espaço ocupado da barra. Fica pronta quando `progress` chega a `weapon.price`.
// `ammo`: tiros na carga (só armas de distância; corpo a corpo fica em 0).
// `reloadAt`: quando termina a recarga automática em andamento (Arco, be15).
// `durability`: o que resta da armadura com durabilidade (be37).
// `shopId` (be45): o item da loja de onde ele veio; só com ele o item se vende. Arma da IA não tem.
export type WeaponSlot = { weapon: Weapon; progress: number; ammo: number; reloadAt?: number; durability?: number; shopId?: ShopItemId };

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
  // Munição que a recarga gasta (sem ela, a recarga custa materiais: arco e C4).
  ammoType?: AmmoKind;
  // Material industrial da recarga (be32); 0 quando a arma não cobra.
  ammoIndustrialCost?: number;
  // Mira com o botão direito (sniper, pistola, binóculo) e o alcance do tiro, para o laser.
  scope?: Scope;
  range?: number;
  // Arco: segurar o clique puxa a corda (níveis em app/game/draw.ts).
  draw?: boolean;
  // be48/be49: dispersão da arma (graus para cada lado), para o cone na frente da arma.
  inaccuracy?: number;
  // O mesmo, mirando: só a arma de chumbos (o cone fica nessa abertura enquanto se mira).
  aimedInaccuracy?: number;
  // be45: quanto a venda devolve (metade do preço). Sem ele, o item não se vende (arma da IA).
  sellValue?: SellValue;
};

// be45: materiais e material industrial que a venda de um item devolve.
export type SellValue = { matter: number; industrial: number };

// Armas de distância soltam projétil e gastam munição; corpo a corpo, não.
export function isRanged(weapon: Pick<WeaponSpec, "weapon_type">): boolean {
  return weapon.weapon_type !== "corpo_a_corpo";
}

export function isReady(slot: WeaponSlot): boolean {
  return slot.progress >= slot.weapon.price;
}
