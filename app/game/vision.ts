import { armorSpeedFactor, maxHealthOf, wornArmor } from "@/app/game/armor";
import { rosterView } from "@/app/game/roster";
import type {
  Cave,
  CellChar,
  CavePlayer,
  PlayerView,
  Position,
  VisibleCrack,
  SpriteState,
  VisiblePlayer,
  VisibleProjectile,
  VisibleGrave,
} from "@/app/types/cave";
import { MAX_HEALTH, VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";
import { sightBlockers, structureView } from "@/app/game/structures";
import { aimingScope } from "@/app/game/scope";
import { flagInReach, flagView } from "@/app/game/ctf";
import { rememberForPlayer } from "@/app/game/player-memory";
import { minerTimer, remainingSeconds } from "@/app/game/miner";
import { elevatedRadius, inRoom, roofSeenFromGround, seenFromRoof, seesPlayer } from "@/app/game/house";
import type { Team } from "@/app/types/room";
import { isRanged, isReady, type SlotView, type WeaponSlot } from "@/app/types/weapon";
import { crackStage, isBreakable, viewChar, wallHealthAt } from "@/app/game/blocks";
import { mapCell, visibleMapRows } from "@/app/game/line-of-sight";
import { litCells } from "@/app/game/vision-light";
import { cheatOn, enabledCheats } from "@/app/game/cheats";
import { deathView } from "@/app/game/health";
import { batteryDockInReach } from "@/app/game/battery-dock";
import { minerGrace, minerHumFor, minerReload, minerView } from "@/app/game/miner";
import { fullMapRows, revealedWindow } from "@/app/game/reveal";
import { heldSlot } from "@/app/game/inventory";
import { weaponWait } from "@/app/game/weapon-wait";
import { projectileWidthOf } from "@/app/game/projectile";
import { turretReloadView } from "@/app/game/turret";
import { warehouseView } from "@/app/game/warehouse";
import { nearOwnShop, shopDistance, shopIsNearest } from "@/app/game/shop-counter";
import { missingFor, repairTarget } from "@/app/game/base-buildings";
import { sellValue } from "@/app/game/shop";
import { healHintView } from "@/app/game/potion";
import { stationsView } from "@/app/game/healing-station";
import { groundItemsView } from "@/app/game/ground-items";
import { graveInReach, openGrave } from "@/app/game/grave";

const HIDDEN = " ";
const keyOf = ({ x, y }: Position): string => `${x},${y}`;

function slotView(slot: WeaponSlot): SlotView {
  return {
    name: slot.weapon.name,
    weaponType: slot.weapon.weapon_type,
    description: slot.weapon.description,
    price: slot.weapon.price,
    progress: Math.min(slot.progress, slot.weapon.price),
    status: isReady(slot) ? "pronta" : "construindo",
    ammo: isRanged(slot.weapon) ? slot.ammo : null,
    ammoCapacity: isRanged(slot.weapon) ? slot.weapon.ammo_capacity : null,
    ammoCost: isRanged(slot.weapon) ? slot.weapon.ammo_cost : null,
    ...(slot.weapon.ammoType && { ammoType: slot.weapon.ammoType }),
    ammoIndustrialCost: isRanged(slot.weapon) ? (slot.weapon.ammoIndustrialCost ?? 0) : 0,
    ...(slot.weapon.scope && { scope: slot.weapon.scope, range: slot.weapon.max_range }),
    ...(slot.weapon.draw && { draw: true }),
    ...(slot.weapon.inaccuracy && { inaccuracy: slot.weapon.inaccuracy }),
    // Chumbos: a abertura para cada lado é metade do leque.
    ...(slot.weapon.pellets && { inaccuracy: slot.weapon.pellets.spread / 2, aimedInaccuracy: slot.weapon.pellets.aimedSpread / 2 }),
    ...withSellValue(slot),
  };
}

// be45: só o item que veio da loja leva o valor de venda (arma da IA, não).
function withSellValue(slot: WeaponSlot) {
  const value = sellValue(slot);
  return value ? { sellValue: value } : {};
}

// be45: perto da loja da própria casa (a mesma distância da compra), o inventário deixa vender.
function withCanSell(cave: Cave, me: CavePlayer) {
  return nearOwnShop(cave, me) ? { canSell: true } : {};
}

function spriteOf(player: CavePlayer): SpriteState {
  const slot = heldSlot(player);
  const inHand = isReady(slot) ? slot.weapon : null;
  return {
    username: player.username,
    team: player.team,
    facing: player.facing,
    lookAngle: player.lookAngle,
    weapon: inHand?.name ?? null,
    weaponType: inHand?.weapon_type ?? null,
    steps: player.steps,
    punches: player.punches,
    forges: player.forges,
    health: player.health, dashes: player.dashes, dashAngle: player.dashAngle, dashFrom: player.dashFrom,
    hitAngle: player.hitAngle,
    dead: player.dead !== undefined,
    ...(player.spinning && { spinning: true }),
    ...(player.dummy && { dummy: true }),
    ...(player.drawingSince !== undefined && { drawing: true }),
    ...(player.carrying && { carryingFlag: player.carrying }),
    ...(player.heals && { heals: player.heals }),
    ...armorSprite(player),
  };
}

// be37: o corpo da armadura vestida e, se ela dá vida extra, a vida máxima.
function armorSprite(player: CavePlayer): Pick<SpriteState, "armor" | "maxHealth"> {
  const armor = wornArmor(player);
  if (!armor) return {};
  const max = maxHealthOf(player);
  return { armor: armor.look, ...(max !== MAX_HEALTH && { maxHealth: max }) };
}

// Visão do mapa guardada por jogador: vale até ele mudar de célula ou o mapa mudar (AC-228, AC-230).
type SightMemory = { x: number; y: number; mapVersion: number; blockers: string; sightRows: string[]; consulted: Uint8Array };
const sightMemories = new WeakMap<Cave, Map<string, SightMemory>>();

function sightRowsOf(cave: Cave, playerId: string, position: Position): string[] {
  let memories = sightMemories.get(cave);
  if (!memories) {
    memories = new Map();
    sightMemories.set(cave, memories);
  }
  // Quem saiu da caverna não precisa mais da visão guardada.
  for (const id of memories.keys()) if (!cave.players.has(id)) memories.delete(id);
  const memory = memories.get(playerId);
  const blockers = sightBlockers(cave);
  const mapVersion = cave.map.version ?? 0;
  const sameCell = memory !== undefined && memory.x === position.x && memory.y === position.y && memory.blockers === blockers;
  if (sameCell && memory.mapVersion === mapVersion) return memory.sightRows;
  // O mapa mudou, mas talvez longe: se nenhuma célula que mudou foi lida pelas linhas nem está à vista,
  // a visão é a mesma (só a versão guardada anda).
  if (sameCell && !sightChangedBy(cave, memory)) {
    memory.mapVersion = mapVersion;
    return memory.sightRows;
  }
  // A mina vai para o jogador como bloco escuro (AC-224).
  const consulted = new Uint8Array(cave.map.width * cave.map.height);
  const sightRows = visibleMapRows(cave, position, viewChar, consulted);
  memories.set(playerId, { x: position.x, y: position.y, mapVersion, blockers, sightRows, consulted });
  return sightRows;
}

// Alguma célula que mudou desde a visão guardada pesa nela? (lida pelas linhas, ou à vista.) Sem a lista
// de mudanças (mapa de teste mexido direto), responde que sim: refaz.
function sightChangedBy(cave: Cave, memory: SightMemory): boolean {
  const { changes, width } = cave.map;
  if (!changes || changes.length !== cave.map.version) return true;
  for (let v = memory.mapVersion; v < changes.length; v++) {
    const index = changes[v];
    if (memory.consulted[index] === 1 || memory.sightRows[Math.floor(index / width)][index % width] !== HIDDEN) return true;
  }
  return false;
}

// be34: o zumbido entra na view só quando há (sem a chave, a view fica igual à de antes).
function withMinerHum(cave: Cave, me: CavePlayer, now: number) {
  const minerHum = minerHumFor(cave, me, now);
  return minerHum ? { minerHum } : {};
}

// be39: o convite de recarga entra na view só perto de uma torreta do próprio time.
function withTurretReload(cave: Cave, me: CavePlayer) {
  const turretReload = turretReloadView(cave, me);
  return turretReload ? { turretReload } : {};
}

// O armazém do time entra na view só para quem está na área da base (a chave some fora dela).
function withWarehouse(cave: Cave, me: CavePlayer) {
  const warehouse = warehouseView(cave, me);
  return warehouse ? { warehouse } : {};
}

// F vale para o que estiver mais perto (no empate, a loja): abrir a loja (`shopNear`, que também deixa
// comprar) ou consertar uma construção quebrada (`repairHint`).
function withShopOrRepair(cave: Cave, me: CavePlayer) {
  const target = repairTarget(cave, me);
  const shop = shopDistance(cave, me);
  if (shop !== null && shopIsNearest(cave, me) && (!target || shop <= target.distance)) return { shopNear: true };
  if (!target) return {};
  return { repairHint: { building: target.building, missing: missingFor(cave, me.team, target.building), at: target.at } };
}

// be40: o convite de cura entra na view só com poção na mão e aliado ferido colado.
function withHealHint(cave: Cave, me: CavePlayer) {
  const healHint = healHintView(cave, me);
  return healHint ? { healHint } : {};
}

// be44: o que a tecla F alcança agora (pegar a bandeira, encaixar a bateria), para o balão da tela.
function withFKeyTargets(cave: Cave, me: CavePlayer, now: number) {
  const flag = flagInReach(cave, me, now);
  const dock = batteryDockInReach(cave, me);
  return { ...(flag && { flagPickup: { x: Math.round(flag.at.x), y: Math.round(flag.at.y) } }), ...(dock && { batteryDock: dock }) };
}

// be54: lápides à vista, em coordenadas da view. A de quem ainda está morto fica de fora: o boneco caído já é a lápide.
function gravesView(cave: Cave, originX: number, originY: number, seen: (cell: Position) => boolean): VisibleGrave[] {
  const graves: VisibleGrave[] = [];
  for (const { id, at, ownerId, ownerName } of cave.graves) {
    if (cave.players.get(ownerId)?.dead) continue;
    const cell = { x: Math.round(at.x) - originX, y: Math.round(at.y) - originY };
    if (seen(cell)) graves.push({ id, x: at.x - originX, y: at.y - originY, owner: ownerName });
  }
  return graves;
}

// be54: o convite "F: Saquear corpo" (com os segundos que faltam, saqueando) e o painel da lápide aberta.
function withLoot(cave: Cave, me: CavePlayer, now: number) {
  const open = openGrave(cave, me);
  if (open) {
    const panel = { graveId: open.id, owner: open.ownerName, slots: open.slots.map(slotViewOrNull), backpack: open.backpack.map(slotViewOrNull), armor: slotViewOrNull(open.armor) };
    return { gravePanel: panel };
  }
  const looting = me.looting;
  const grave = looting ? cave.graves.find((candidate) => candidate.id === looting.graveId) : graveInReach(cave, me);
  if (!grave) return {};
  const at = { x: Math.round(grave.at.x), y: Math.round(grave.at.y) };
  return { lootHint: looting ? { at, remainingMs: remainingSeconds(looting.endsAt, now) } : { at } };
}

const slotViewOrNull = (slot: WeaponSlot | null): SlotView | null => (slot ? slotView(slot) : null);

export function buildView(cave: Cave, playerId: string, now = Date.now()): PlayerView {
  const me = cave.players.get(playerId);
  if (!me) throw new Error(`Jogador ${playerId} não está na caverna`);

  const originX = me.position.x - Math.floor(VIEW_WIDTH / 2);
  const originY = me.position.y - Math.floor(VIEW_HEIGHT / 2);

  // Do andar de cima (telhado ou torre) se vê por cima das paredes, até este raio.
  const radius = me.floor === 1 ? elevatedRadius(cave, me) : 0;
  const lit = litCells(cave);
  // Células a mais de cada lado da janela enquanto mira com luneta (sniper, pistola, binóculo).
  const zoom = Math.max(0, aimingScope(me)?.cells ?? 0);
  const litInView: Position[] = [];
  // Modo de teste: o mapa inteiro, todos os jogadores e construções (reveal.ts).
  const reveal = cheatOn(me, "reveal");
  const sightRows = reveal ? fullMapRows(cave) : sightRowsOf(cave, playerId, me.position);
  const rows: string[] = [];
  for (let row = 0; row < VIEW_HEIGHT; row++) {
    let line = "";
    for (let col = 0; col < VIEW_WIDTH; col++) {
      const target = { x: originX + col, y: originY + row };
      const cell = mapCell(cave, target.x, target.y);
      if (me.floor === 1) {
        // Do telhado, enxerga por cima das paredes (seenFromRoof).
        line += cell !== null && seenFromRoof(me.position, target, radius) ? viewChar(cell) : HIDDEN;
        continue;
      }
      // Célula acesa vale mesmo fora do raio de visão, se houver linha de visão (ASM-107).
      const isLit = cell !== null && lit.has(keyOf(target)) && sightRows[target.y][target.x] !== HIDDEN;
      if (isLit) litInView.push({ x: col, y: row });
      line += cell !== null && (isLit || sightRows[target.y]?.[target.x] !== HIDDEN) ? viewChar(cell) : HIDDEN;
    }
    rows.push(line);
  }
  if (reveal) rows.splice(0, rows.length, ...revealedWindow(cave, originX, originY));

  const players: VisiblePlayer[] = [];
  for (const other of cave.players.values()) {
    if (other.id === playerId) continue;
    const x = other.position.x - originX;
    const y = other.position.y - originY;
    // Visão sem limite de janela (be17, AC-208): vale o que se enxerga em linha reta.
    const groundSeen = (cellX: number, cellY: number) => (sightRows[cellY]?.[cellX] ?? HIDDEN) !== HIDDEN;
    // Do telhado: o raio de visão. Do chão: a célula à vista, ou (quem está no telhado) a casa à vista.
    let cellVisible = groundSeen(other.position.x, other.position.y);
    if (me.floor === 1) cellVisible = seenFromRoof(me.position, other.position, radius);
    else if (other.floor === 1) cellVisible = roofSeenFromGround(cave, other, groundSeen);
    if (!reveal && !seesPlayer(cave, me, other, cellVisible)) continue;
    players.push({ ...spriteOf(other), x, y, at: { ...other.exact }, floor: other.floor });
  }

  // Projéteis em células que o jogador enxerga. O próprio tiro nunca some na
  // sombra (be17, AC-210): quem atirou vê a bala sempre que ela está na tela.
  const projectiles: VisibleProjectile[] = [];
  for (const projectile of cave.projectiles) {
    const x = projectile.position.x - originX;
    const y = projectile.position.y - originY;
    const cellX = Math.round(x);
    const cellY = Math.round(y);
    // Mirando com luneta, a tela se afasta: os tiros dessa área maior também vêm.
    if (cellX < -zoom || cellY < -zoom || cellX >= VIEW_WIDTH + zoom || cellY >= VIEW_HEIGHT + zoom) continue;
    const mine = projectile.ownerId === playerId;
    // Na janela vale o que ela mostra; fora dela (área a mais da mira), a visão do mapa.
    const shown = rows[cellY]?.[cellX] ?? sightRows[originY + cellY]?.[originX + cellX] ?? HIDDEN;
    if (!mine && shown === HIDDEN) continue;
    projectiles.push({ id: projectile.id, x, y, direction: projectile.direction, angle: projectile.angle, weaponType: projectile.weaponType, weapon: projectile.weapon.name, width: projectileWidthOf(projectile.weapon), ...(projectile.fromRoof && projectile.start && { start: { x: projectile.start.x - originX, y: projectile.start.y - originY } }) });
  }

  // Paredes rachadas que o jogador enxerga.
  const cracks: VisibleCrack[] = [];
  for (const [index, damage] of cave.wallDamage) {
    const mapX = index % cave.map.width;
    const mapY = Math.floor(index / cave.map.width);
    const seenChar = sightRows[mapY]?.[mapX];
    if (seenChar === undefined || !isBreakable(seenChar as CellChar)) continue;
    cracks.push({ x: mapX - originX, y: mapY - originY, stage: crackStage(damage, wallHealthAt(cave.map, mapX, mapY)) });
  }

  const seen = ({ x, y }: Position) => {
    const mapX = originX + x;
    const mapY = originY + y;
    return sightRows[mapY]?.[mapX] !== undefined && sightRows[mapY][mapX] !== HIDDEN;
  };
  // C4 plantados (uma posição por célula, be31) e explosões recentes em células que o jogador enxerga.
  // Bombas e explosões acontecem no chão. Do telhado se vê o chão em volta (menos
  // dentro dos cômodos, como com as pessoas); do chão, o que está à vista.
  const seenFrom = (cell: Position) => {
    if (me.floor === 0 || reveal) return seen(cell);
    const at = { x: originX + cell.x, y: originY + cell.y };
    return seenFromRoof(me.position, at, radius) && !cave.houses.some((house) => inRoom(house, at.x, at.y));
  };
  const chargeCells = new Map(cave.charges.map(({ position }) => [`${position.x},${position.y}`, { x: position.x - originX, y: position.y - originY }]));
  const charges = [...chargeCells.values()].filter(seenFrom);
  const explosions = cave.explosions.map(({ id, position, radius }) => ({ id, x: position.x - originX, y: position.y - originY, radius })).filter(seenFrom);

  const wait = weaponWait(me, now);
  return {
    rows,
    sightRows,
    origin: { x: originX, y: originY },
    players,
    ...{ self: spriteOf(me), selfAt: { ...me.exact }, inputSeq: me.inputSeq },
    slots: me.slots.map((slot) => slot?.weapon.name ?? null),
    slotDetails: me.slots.map((slot) => (slot ? slotView(slot) : null)),
    backpack: me.backpack.map((slot) => (slot ? slotView(slot) : null)),
    armor: me.armor ? slotView(me.armor) : null,
    ...(wornArmor(me)?.speed && { armorSpeed: armorSpeedFactor(wornArmor(me)) }),
    selectedSlot: me.selectedSlot,
    points: me.points,
    industrial: me.industrial,
    ammoStock: { ...me.ammoStock },
    ...withWarehouse(cave, me),
    ...withShopOrRepair(cave, me),
    ...withCanSell(cave, me),
    plantedCharges: cave.charges.filter((charge) => charge.ownerId === playerId).length,
    team: me.team,
    aimAngle: me.aimAngle,
    ...{ projectiles, cracks, charges, explosions, groundItems: groundItemsView(cave, originX, originY, seenFrom), graves: gravesView(cave, originX, originY, seenFrom), ...withLoot(cave, me, now), ...structureView(cave, me, originX, originY, rows, reveal, zoom && sightRows), ...stationsView(cave, originX, originY, rows, reveal, zoom && sightRows), reveal, cheats: enabledCheats(me), miner: minerView(cave, sightRows, reveal), ...withMinerHum(cave, me, now), ...withTurretReload(cave, me), ...withHealHint(cave, me), ...withFKeyTargets(cave, me, now), death: deathView(me), hitsLanded: me.hitsLanded ?? 0, ...(wait && { weaponWait: wait }) },
    lit: litInView,
    roster: rosterView(cave),
    ...(minerTimer(cave, now) && { minerTimer: minerTimer(cave, now) }),
    ...(minerGrace(cave, me.team) && { minerGrace: minerGrace(cave, me.team) }),
    ...(minerReload(cave) && { minerReload: minerReload(cave) }),
    allies: [...cave.players.values()].filter((other) => other.team === me.team && other.id !== playerId && !other.dead && !other.dummy).map((other) => ({ username: other.username, x: other.exact.x, y: other.exact.y })),
    // Memória do próprio jogador (o "ver tudo" não conta como explorado).
    ...(!reveal && memoryView(cave, me.team, playerId, sightRows)),
    ...(cave.map.resets && { mapResets: cave.map.resets }),
    ...flagView(cave, now, (x, y) => reveal || (sightRows[y]?.[x] ?? HIDDEN) !== HIDDEN, me.exact),
  };
}

function memoryView(cave: Cave, team: Team, playerId: string, sightRows: string[]) {
  const { rows, version } = rememberForPlayer(cave, team, playerId, sightRows);
  return { memoryRows: rows, memoryVersion: version };
}
