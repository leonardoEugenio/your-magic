import { armorSpeedFactor, wornArmor } from "@/app/game/armor";
import {
  type Cave,
  type CaveMap,
  type CavePlayer,
  MAX_HEALTH,
  MOVE_BURST_STEPS,
  SLOT_COUNT,
} from "@/app/types/cave";
import { angleForDirection, directionForAngle } from "@/app/game/grid";
import { facingFor, MOVE_STEP_MS, SPIN_SPEED, stepBody, TURBO_SPEED } from "@/app/game/body";
import { cheatOn } from "@/app/game/cheats";
import { AIM_SPEED, aimingScope, setAiming } from "@/app/game/scope";
import { startSpin } from "@/app/game/spin";
import { BACKPACK_SIZE, heldSlot } from "@/app/game/inventory";
import { noWarehouses } from "@/app/game/warehouse";
import { noRepairs } from "@/app/game/base-buildings";
import { emptyAmmo } from "@/app/types/resources";
import { releaseDraw } from "@/app/game/draw";
import { blocksBody } from "@/app/game/structures";
import { entranceBlocks, towerPairsOf } from "@/app/game/tower";
import { footstep, stepSounds } from "@/app/game/step-sounds";
import { blocksOnRoof, buildHouses, roofStrike, takeStairs } from "@/app/game/house";
import { dashResting, isPunch, punchBlockResting, strike } from "@/app/game/melee";
import { plant } from "@/app/game/charge";
import { drinkPotion } from "@/app/game/potion";
import { fire } from "@/app/game/projectile";
import { findSpawn } from "@/app/game/spawn";
import { dummiesFor, pinDummy } from "@/app/game/dummy";
import { isRanged, isReady, type WeaponSlot } from "@/app/types/weapon";
import { emitSound } from "@/app/game/sound";
import type { Team } from "@/app/types/room";
import { DEFAULT_LOOT_RULE, type LootRule } from "@/app/types/loot";

export type MoveResult = "moved" | "blocked" | "too-soon" | "unknown-player";
// "shot": a arma de distância soltou um projétil · "no-ammo": sem munição.
// "ground-full": já há 20 itens no chão · "cell-full": já há 2 C4 na célula (be31, aviso na tela).
// "healing": começou a beber a poção (be40) · "health-full": vida cheia, nada gasto (aviso na tela).
export type AttackResult = "healing" | "health-full" | "broke" | "cracked" | "swung" | "shot" | "planted" | "no-ammo" | "ground-full" | "cell-full" | "no-weapon" | "too-soon" | "unknown-player";

// Recebe o mapa já gerado (generateMap, em app/game/map.ts) para manter estas regras puras.
// `capturesToWin` (be42): quantas bandeiras um time captura para vencer (a sala escolhe).
// `lootRule` (be56): o que se perde ao morrer (a sala também escolhe).
export function createCave(map: CaveMap, capturesToWin = 1, lootRule: LootRule = DEFAULT_LOOT_RULE): Cave {
  const cave: Cave = { map, startCells: [], flagStates: { vermelho: { status: "base" }, azul: { status: "base" } }, score: { vermelho: 0, azul: 0 }, capturesToWin, lootRule, players: new Map(), projectiles: [], charges: [], wallDamage: new Map(), explosions: [], structures: new Map(), warehouses: noWarehouses(), repairs: noRepairs(), stations: [], groundItems: [], graves: [], houses: [], notices: [] };
  buildHouses(cave);
  // be57: o mapa do começo (já com os quintais limpos), para refazer o que for minerado.
  cave.startCells = [...map.cells];
  // be47: um espantalho de teste ao lado de cada casa.
  for (const { id, username, team, home } of dummiesFor(cave)) pinDummy(spawnPlayer(cave, id, username, team), home);
  // A mineradora nasce desligada: só produz com a bateria encaixada.
  if (map.miner) cave.miner = { position: { ...map.miner }, battery: null, nextAt: 0, lastTick: 0, inside: new Map() };
  return cave;
}


export function spawnPlayer(cave: Cave, id: string, username: string, team: Team): CavePlayer {
  const spawn = findSpawn(cave, team);
  const player: CavePlayer = {
    id,
    username,
    team,
    position: spawn,
    exact: { ...spawn },
    floor: 0,
    points: 0,
    industrial: 0,
    ammoStock: emptyAmmo(),
    facing: team === "vermelho" ? "right" : "left",
    aimAngle: team === "vermelho" ? 0 : 180,
    lookAngle: team === "vermelho" ? 0 : 180,
    slots: Array<null>(SLOT_COUNT).fill(null),
    backpack: Array<null>(BACKPACK_SIZE).fill(null),
    armor: null,
    selectedSlot: 0,
    steps: 0,
    punches: 0,
    forges: 0,
    lastMoveAt: -Infinity,
    moveTokens: MOVE_BURST_STEPS,
    walked: 0,
    inputSeq: 0,
    lastPunchAt: -Infinity,
    health: MAX_HEALTH,
    dashes: 0,
    reloadReadyAt: -Infinity,
    dashAngle: 0,
  };
  cave.players.set(id, player);
  return player;
}

// Reaparece na base do novo time, mantendo os pontos de matéria e as armas.
export function switchTeam(cave: Cave, id: string, team: Team): CavePlayer | undefined {
  const player = cave.players.get(id);
  if (!player) return undefined;
  player.team = team;
  player.position = findSpawn(cave, team, id);
  player.exact = { ...player.position };
  player.floor = 0;
  player.stairsLocked = false;
  player.dead = undefined;
  return player;
}

// Menor mudança de mira que vale a pena mostrar aos outros (be15).
export const LOOK_MIN_CHANGE = 1;

// Para onde o rosto olha (be15): só aparência. Não mexe na direção do passo
// (`facing`), na mira dos golpes (`aimAngle`) nem em nenhuma outra regra.
// Devolve true se mudou o bastante para os outros verem.
export function look(cave: Cave, id: string, angle: number): boolean {
  const player = cave.players.get(id);
  if (!player || !Number.isFinite(angle)) return false;
  const difference = Math.abs((((angle - player.lookAngle) % 360) + 540) % 360 - 180);
  if (difference < LOOK_MIN_CHANGE) return false;
  player.lookAngle = angle;
  return true;
}

export function removePlayer(cave: Cave, id: string): void {
  cave.players.delete(id);
  // Os C4 de quem sai somem sem explodir.
  cave.charges = cave.charges.filter((charge) => charge.ownerId !== id);
}

// Um passo de movimento livre (be15), com dx e dy valendo -1, 0 ou 1: anda um
// quarto de célula, deslizando pelas paredes. Encostar numa parede só bloqueia:
// quebrar é com o ataque (clique ou Espaço). Os passos vêm a cada 50 ms, e pedidos
// que chegam juntos pela rede usam os passos guardados.
export function move(cave: Cave, id: string, dx: number, dy: number, now: number, seq = 0): MoveResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";
  player.inputSeq = Math.max(player.inputSeq, seq);
  if (dx === 0 && dy === 0) return "blocked";
  // Partida acabou (alguém fez o ponto): ninguém anda até a próxima começar.
  if (cave.winner) return "blocked";
  // be22: durante o dash o boneco não anda (é o dash que o leva). be30: nem
  // durante o empurrão da explosão.
  if (player.dashing || player.knockback) return "blocked";

  const refill = Number.isFinite(player.lastMoveAt) ? (now - player.lastMoveAt) / MOVE_STEP_MS : MOVE_BURST_STEPS;
  player.moveTokens = Math.min(MOVE_BURST_STEPS, player.moveTokens + Math.max(0, refill));
  player.lastMoveAt = now;
  if (player.moveTokens < 1) return "too-soon";
  player.moveTokens -= 1;

  player.facing = facingFor(dx, dy, player.facing);
  // No telhado (andar 1) só se anda dentro da área da casa.
  const solid = (x: number, y: number) => (player.floor === 1 ? blocksOnRoof(cave, x, y) : blocksBody(cave, x, y, player.team));
  // Mirando (botão direito com luneta) ou puxando a corda do arco, anda a 1/3 da velocidade.
  const slowed = aimingScope(player) !== undefined || player.drawingSince !== undefined;
  // be37: a armadura vestida muda o passo (−5% anda 95%).
  // be46: girando o machado, anda 1,5 vez mais rápido.
  const spinning = player.spinning ? SPIN_SPEED : 1;
  const speed = (cheatOn(player, "turbo") ? TURBO_SPEED : 1) * (slowed ? AIM_SPEED : 1) * spinning * armorSpeedFactor(wornArmor(player));
  const { at } = stepBody(player.exact, dx, dy, solid, speed);
  // A escada da torre de vigia é uma parede pelos lados: só se entra de frente.
  if (player.floor === 0 && entranceBlocks(towerPairsOf(cave), at.x, at.y)) return "blocked";
  const walked = Math.hypot(at.x - player.exact.x, at.y - player.exact.y);
  const from = player.position;
  player.exact = at;
  player.position = { x: Math.round(at.x), y: Math.round(at.y) };
  stepSounds(cave, player, from);
  takeStairs(cave, player);
  player.walked += walked;
  // As pernas trocam a cada meia célula andada.
  while (player.walked >= 0.5) {
    player.walked -= 0.5;
    player.steps += 1;
    footstep(cave, player);
  }

  return walked > 0 ? "moved" : "blocked";
}

// Bate com a arma pronta do espaço selecionado na direção para onde o boneco
// olha, com o intervalo dela. Arma de distância solta um projétil e gasta 1
// tiro. Soco e corpo a corpo batem na hora (ver strike em melee.ts).
export function attack(cave: Cave, id: string, now: number, angle?: number, special = false): AttackResult {
  const player = cave.players.get(id);
  if (!player) return "unknown-player";

  // Atalho vazio selecionado = mão vazia = soco.
  const slot = heldSlot(player);
  if (!isReady(slot)) return "no-weapon";
  // Com a bandeira na mão não se usa arma nem item (solta com G); com a partida acabada, nada.
  if (player.carrying || cave.winner) return "no-weapon";
  // O binóculo só mira (botão direito): o clique não bate.
  if (slot.weapon.scope && !isRanged(slot.weapon)) return "no-weapon";
  // Girando com o machado não se golpeia (o giro já fere em volta).
  if (player.dashing || player.knockback || player.spinning) return "too-soon";
  if (special && slot.weapon.spin) return startSpin(cave, player, slot.weapon, now) ? "swung" : "too-soon";
  // O botão direito não faz nada com o arco (por enquanto).
  if (special && slot.weapon.draw) return "no-weapon";
  const rushed = cheatOn(player, "noCooldown");
  if (!rushed && (now - player.lastPunchAt < slot.weapon.cooldown || now < player.reloadReadyAt)) return "too-soon";
  if (!rushed && punchBlockResting(player, slot.weapon, now)) return "too-soon";
  if (!rushed && special && slot.weapon.dash && dashResting(player, slot.weapon, now)) return "too-soon";
  player.aimAngle = angle ?? angleForDirection(player.facing);
  player.facing = directionForAngle(player.aimAngle);
  player.lookAngle = player.aimAngle;
  // be40: poção na mão: o clique esquerdo bebe (o direito não faz nada).
  if (slot.weapon.potion) {
    if (special) return "no-weapon";
    const potion = drinkPotion(cave, player, now);
    return potion === "started" ? "healing" : potion === "full" ? "health-full" : "too-soon";
  }
  // be44 (ASM-318): a bateria encaixa com F (battery-dock.ts); o clique com ela na mão não faz nada.
  if (slot.weapon.battery) return "no-weapon";
  // No telhado: nada de C4, e o golpe só acerta jogadores (não quebra blocos).
  if (player.floor === 1 && (slot.weapon.plantable || !isRanged(slot.weapon))) {
    if (slot.weapon.plantable) return "no-weapon";
    player.lastPunchAt = now;
    player.punches += 1;
    roofStrike(cave, player, slot.weapon, player.aimAngle);
    return "swung";
  }
  if (slot.weapon.plantable) {
    const planted = plant(cave, player);
    if (planted === "no-ammo") return dryFire(cave, player, slot, now);
    if (planted !== "planted") return planted;
    player.lastPunchAt = now;
    player.punches += 1;
    player.hitAngle = player.aimAngle;
    return "planted";
  }
  // Arco: o nível da corda puxada decide alcance e velocidade da flecha.
  const draw = slot.weapon.draw ? releaseDraw(player, slot.weapon, now) : undefined;
  if (isRanged(slot.weapon) && fire(cave, player, now, draw) === "no-ammo") return dryFire(cave, player, slot, now);

  player.lastPunchAt = now;
  player.punches += 1;
  player.hitAngle = player.aimAngle;
  if (isRanged(slot.weapon)) return "shot";
  const result = strike(cave, player, slot.weapon, player.aimAngle, now, special);
  if (isPunch(slot.weapon) && (result === "broke" || result === "cracked")) player.punchBlockAt = now;
  return result;
}

// be43: tentou atirar (ou plantar) sem munição: "plin" só para quem tentou. O gatilho seco conta o
// intervalo da arma, para o som não repetir a cada pedido com o botão segurado. O arco voltando a
// flecha sozinho (recarga automática) não toca: a munição não acabou, está voltando.
function dryFire(cave: Cave, player: CavePlayer, slot: WeaponSlot, now: number): "no-ammo" {
  if (slot.reloadAt !== undefined && slot.reloadAt > now) return "no-ammo";
  player.lastPunchAt = now;
  emitSound(cave, "sem-municao", player.exact, player.id);
  return "no-ammo";
}

// Seleciona o espaço da barra (0 a 8). Devolve true se a seleção mudou.
export function selectSlot(cave: Cave, id: string, slot: number): boolean {
  const player = cave.players.get(id);
  if (!player || !Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) return false;
  const changed = player.selectedSlot !== slot;
  player.selectedSlot = slot;
  // Trocar de arma solta a mira (a arma nova pode nem ter luneta) e a corda do arco.
  if (changed) setAiming(player, false);
  if (changed) player.drawingSince = undefined;
  return changed;
}

// Passa para o próximo (+1) ou o anterior (-1) espaço, com volta do 9 ao 1 e do 1 ao 9.
export function cycleSlot(cave: Cave, id: string, delta: 1 | -1): boolean {
  const player = cave.players.get(id);
  if (!player) return false;
  return selectSlot(cave, id, (player.selectedSlot + delta + SLOT_COUNT) % SLOT_COUNT);
}
