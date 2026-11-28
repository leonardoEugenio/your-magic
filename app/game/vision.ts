import type {
  Cave,
  CavePlayer,
  CellChar,
  PlayerView,
  Position,
  SpriteState,
  ViewChar,
  VisiblePlayer,
  VisibleProjectile,
} from "@/app/types/cave";
import { VIEW_HEIGHT, VIEW_WIDTH, VISION_RADIUS } from "@/app/types/cave";
import { blocksSightAt, structureView } from "@/app/game/structures";
import { seenFromRoof, seesPlayer } from "@/app/game/house";
import type { Team } from "@/app/types/room";
import { isRanged, isReady, type SlotView, type WeaponSlot } from "@/app/types/weapon";

const HIDDEN: ViewChar = " ";

function cellAt(cave: Cave, x: number, y: number): CellChar | null {
  const { width, height, cells } = cave.map;
  if (x < 0 || y < 0 || x >= width || y >= height) return null;
  return cells[y * width + x];
}

const blocksSight = (cell: CellChar): boolean => cell === "#" || cell === "X";

// Células da linha reta (Bresenham) de `from` até `to`, incluindo as duas pontas.
function lineBetween(from: Position, to: Position): Position[] {
  const points: Position[] = [];
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  const stepX = from.x < to.x ? 1 : -1;
  const stepY = from.y < to.y ? 1 : -1;
  let error = dx - dy;
  let x = from.x;
  let y = from.y;
  while (true) {
    points.push({ x, y });
    if (x === to.x && y === to.y) return points;
    const doubled = 2 * error;
    if (doubled > -dy) {
      error -= dy;
      x += stepX;
    }
    if (doubled < dx) {
      error += dx;
      y += stepY;
    }
  }
}

const withinRadius = (from: Position, to: Position): boolean =>
  (to.x - from.x) ** 2 + (to.y - from.y) ** 2 <= VISION_RADIUS * VISION_RADIUS;

// Uma célula é visível se está dentro do raio de visão e nenhuma célula
// intermediária da linha reta bloqueia a vista. A própria célula alvo pode ser
// parede: é a parede que bloqueia, e ela aparece.
function isVisible(cave: Cave, from: Position, to: Position): boolean {
  if (!withinRadius(from, to)) return false;
  const line = lineBetween(from, to);
  return line.slice(1, -1).every((p) => {
    const cell = cellAt(cave, p.x, p.y);
    return cell !== null && !blocksSight(cell) && !blocksSightAt(cave, p.x, p.y);
  });
}

export function arrowAngle(from: Position, to: Position): number {
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
}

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
  };
}

function spriteOf(player: CavePlayer): SpriteState {
  const slot = player.slots[player.selectedSlot];
  const inHand = slot && isReady(slot) ? slot.weapon : null;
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
    health: player.health, dashes: player.dashes, dashAngle: player.dashAngle,
  };
}

export function buildView(cave: Cave, playerId: string): PlayerView {
  const me = cave.players.get(playerId);
  if (!me) throw new Error(`Jogador ${playerId} não está na caverna`);

  const originX = me.position.x - Math.floor(VIEW_WIDTH / 2);
  const originY = me.position.y - Math.floor(VIEW_HEIGHT / 2);

  const rows: string[] = [];
  for (let row = 0; row < VIEW_HEIGHT; row++) {
    let line = "";
    for (let col = 0; col < VIEW_WIDTH; col++) {
      const target = { x: originX + col, y: originY + row };
      const cell = cellAt(cave, target.x, target.y);
      line += cell !== null && (me.floor === 1 ? seenFromRoof(me.position, target) : isVisible(cave, me.position, target)) ? cell : HIDDEN;
    }
    rows.push(line);
  }

  const players: VisiblePlayer[] = [];
  for (const other of cave.players.values()) {
    if (other.id === playerId) continue;
    const x = other.position.x - originX;
    const y = other.position.y - originY;
    if (x < 0 || y < 0 || x >= VIEW_WIDTH || y >= VIEW_HEIGHT) continue;
    if (!seesPlayer(cave, me, other, rows[y][x] !== HIDDEN)) continue;
    players.push({ ...spriteOf(other), x, y, at: { ...other.exact }, floor: other.floor });
  }

  // Projéteis em células que o jogador enxerga.
  const projectiles: VisibleProjectile[] = [];
  for (const projectile of cave.projectiles) {
    const x = projectile.position.x - originX;
    const y = projectile.position.y - originY;
    const cellX = Math.floor(x);
    const cellY = Math.floor(y);
    if (cellX < 0 || cellY < 0 || cellX >= VIEW_WIDTH || cellY >= VIEW_HEIGHT || rows[cellY][cellX] === HIDDEN) continue;
    projectiles.push({ x, y, direction: projectile.direction, angle: projectile.angle, weaponType: projectile.weaponType, weapon: projectile.weapon.name });
  }

  // Paredes rachadas que o jogador enxerga.
  const cracks: Position[] = [];
  for (const index of cave.wallDamage.keys()) {
    const x = (index % cave.map.width) - originX;
    const y = Math.floor(index / cave.map.width) - originY;
    if (x >= 0 && y >= 0 && x < VIEW_WIDTH && y < VIEW_HEIGHT && rows[y][x] === "#") cracks.push({ x, y });
  }

  const seen = ({ x, y }: Position) => x >= 0 && y >= 0 && x < VIEW_WIDTH && y < VIEW_HEIGHT && rows[y][x] !== HIDDEN;
  // C4 plantados e explosões recentes em células que o jogador enxerga.
  const charges = cave.charges.map(({ position }) => ({ x: position.x - originX, y: position.y - originY })).filter(seen);
  const explosions = cave.explosions
    .map(({ id, position, radius }) => ({ id, x: position.x - originX, y: position.y - originY, radius }))
    .filter(seen);

  const enemyTeam: Team = me.team === "vermelho" ? "azul" : "vermelho";
  return {
    rows,
    origin: { x: originX, y: originY },
    players,
    ...{ self: spriteOf(me), selfAt: { ...me.exact }, inputSeq: me.inputSeq },
    slots: me.slots.map((slot) => slot?.weapon.name ?? null),
    slotDetails: me.slots.map((slot) => (slot ? slotView(slot) : null)),
    selectedSlot: me.selectedSlot,
    points: me.points,
    team: me.team,
    arrowAngle: arrowAngle(me.position, cave.map.flags[enemyTeam]),
    aimAngle: me.aimAngle,
    ...{ projectiles, cracks, charges, explosions, ...structureView(cave, me, originX, originY, rows) },
  };
}
