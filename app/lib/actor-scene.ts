import { directionForAngle } from "@/app/game/grid";
import { AXE_SWING_MS, drawPose, spinPose } from "@/app/lib/actor-pose";
import { createAxeSwing, createWhirl, placeAxeSwing, placeWhirl } from "@/app/lib/axe-whirl";
import { createDashFx, DASH_FX_MS, destroyDashFx, placeDashFx, type DashFx } from "@/app/lib/dash-scene";
import { playActorSounds, playSpinSound, SPIN_SOUND_MS } from "@/app/lib/actor-sounds";
import { placeBanner } from "@/app/lib/carried-flag";
import { bodyFrame, DASH_MS, PURCHASE_GLOW_MS, gunTip, HAND, MUZZLE_MS, muzzleFrame, PUNCH_MS, SWING_MS, WALK_MS, weaponPose, type WeaponPose } from "@/app/lib/actor-pose";
import { armWith, artOf, bodyFrame as skinBodyFrame, dir8, padWith, SKIN_SCALE, type ArmArt, type Dir8, type Point as SkinPoint, type SkinArt } from "@/app/lib/skin-art";
import { skinBodySheet } from "@/app/lib/skin-sheets";
import { drawArms, createSkinParts, hideSkinParts, placePad, placeParticles, type DrawnArm, type SkinParts } from "@/app/lib/skin-scene";
import { idleSway, punchHand, solveArm } from "@/app/lib/skin-pose";
import { nextComboMove, swingLunge } from "@/app/lib/swing-pose";
import { createDeathPuff, placeDeath } from "@/app/lib/death-effects";
import { createHurtParts, placeHurt } from "@/app/lib/hurt-effects";
import { createMeleeEffects, placePunch, placeSwordSlash } from "@/app/lib/melee-effects";
import { lookDirection } from "@/app/lib/look-direction";
import { TILE_PX } from "@/app/lib/map-chunks";
import type { Frames } from "@/app/lib/pixi-textures";
import { heroSheet, SHEETS, type Sheet } from "@/app/lib/sprites";
import { weaponArt, type WeaponArt } from "@/app/lib/weapon-art";
import type { ArmorLook } from "@/app/types/weapon";
import { healBubbleFrame } from "@/app/lib/heal-bubbles";
import { showDummy } from "@/app/lib/dummy-art";
import { liftPxAt, towerPairs, type TowerPair } from "@/app/lib/tower-lift";
import type { Direction, PlayerView, SpriteState } from "@/app/types/cave";

// Bonecos no PixiJS (be15): o aventureiro de 16 × 24 com as animações de
// parado e andar nas quatro direções, a arma na mão girando para a mira e o
// soco. Nome, vida e dash ficam em HTML por cima (player-sprite.tsx).

type Pixi = typeof import("pixi.js");
type Container = InstanceType<Pixi["Container"]>;

export type Point = { x: number; y: number };
// O que muda a cada quadro: onde cada um está e para onde o próprio jogador mira.
// `selfDrawSince`: quando o próprio jogador começou a puxar a corda do arco (relógio daqui).
export type ActorFrame = { self: Point | null; others: ReadonlyMap<string, Point>; lookAngle: number; selfDrawSince?: number | null };

type Actor = {
  self: boolean;
  name: string;
  floor: number;
  sprite: SpriteState;
  box: InstanceType<Pixi["Container"]>;
  body: InstanceType<Pixi["Sprite"]>;
  weapon: InstanceType<Pixi["Sprite"]>;
  fist: InstanceType<Pixi["Sprite"]>;
  // Estalo do soco.
  pop: InstanceType<Pixi["Sprite"]>;
  flash: InstanceType<Pixi["Sprite"]>;
  slash: InstanceType<Pixi["Sprite"]>;
  // Quando o som do giro do machado tocou pela última vez, e onde o boneco está em relação ao jogador (células).
  spinSoundAt: number;
  rel: { dx: number; dy: number };
  // Morte: a nuvem de fumaça, e quando a tela viu este boneco morrer.
  deathPuff: InstanceType<Pixi["Sprite"]>;
  diedAt: number;
  // Levando dano: o brilho branco por cima do corpo e o estalo.
  hurtGlow: InstanceType<Pixi["Sprite"]>;
  hurtSpark: InstanceType<Pixi["Sprite"]>;
  // Efeito do dash da Espada (criado no primeiro dash deste boneco).
  dashFx?: DashFx;
  // Qual golpe do combo da espada este boneco está dando (0 a 3).
  combo: number;
  whirl: InstanceType<Pixi["Sprite"]>;
  // Golpe do machado: o corte em meia-lua (girado para a mira) e a poeira da pancada no chão.
  axeSlash: InstanceType<Pixi["Sprite"]>;
  axeDust: InstanceType<Pixi["Sprite"]>;
  // Bandeira inimiga na mão (pique bandeira).
  banner: InstanceType<Pixi["Sprite"]>;
  roofShadow: InstanceType<Pixi["Graphics"]>;
  // Peças das skins novas (braço, ombreiras e partículas) e a escala em que o corpo foi desenhado (1, ou 75% numa skin).
  skin: SkinParts;
  bodyScale: number;
  // be40: bolhas verdes de cura, por cima do boneco.
  bubbles: InstanceType<Pixi["Sprite"]>;
  seen: { steps: number; punches: number; dashes: number; purchases: number; heals: number; health: number };
  at: { step: number; punch: number; dash: number; purchase: number; heal: number; hurt: number };
  animating: boolean;
  // Quando a tela viu este boneco começar a puxar a corda (os outros jogadores).
  drawSeen?: number;
};

const FACING_ANGLE = { right: 0, down: 90, left: 180, up: -90 };

// Mira de quem não está golpeando: a local do próprio jogador, ou a que o servidor mandou.
function aimOf(actor: Actor, frame: ActorFrame): number {
  if (actor.self) return frame.lookAngle;
  return actor.sprite.lookAngle ?? FACING_ANGLE[actor.sprite.facing];
}

// Morto: no lugar do boneco, uma lápide (sem arma, soco nem brilho).
function showTomb(actor: Actor, frames: Frames, at: Point, snap: (value: number) => number, now: number): boolean {
  const { box, body } = actor;
  // Acabou de morrer: o corpo ainda é o boneco, achatando atrás da fumaça; depois, a lápide caindo.
  const death = placeDeath(body, actor.deathPuff, frames, now - actor.diedAt);
  const texture = death.tomb ? frames(SHEETS.itens, "lapide") : null;
  const changed = texture !== null && body.texture !== texture;
  if (texture) body.texture = texture;
  body.tint = 0xffffff;
  actor.weapon.visible = false;
  actor.fist.visible = false;
  actor.pop.visible = false;
  actor.hurtGlow.visible = false;
  actor.hurtSpark.visible = false;
  actor.flash.visible = false;
  actor.slash.visible = false;
  actor.whirl.visible = false;
  actor.axeSlash.visible = false;
  actor.axeDust.visible = false;
  actor.bubbles.visible = false;
  hideSkinParts(actor.skin);
  // O corpo que está morrendo ainda é o da skin (75%).
  if (!death.tomb) body.scale.set(body.scale.x * actor.bodyScale, body.scale.y * actor.bodyScale);
  box.position.set(snap((at.x + 0.5) * TILE_PX), snap((at.y + 0.8) * TILE_PX));
  box.zIndex = actor.floor * 10_000 + box.position.y;
  actor.roofShadow.visible = false;
  return changed || death.animating;
}

// Onde a mão e a outra mão de uma skin nova estão agora (porte do desenho do braço do jogo no Roblox). O ombro fica preso ao corpo
// (no mesmo x do repouso da mão) e desce junto com ele; a mão vai para onde a arma ou o soco pedem, até onde o braço alcança.
const PUNCH_REACH_PX = 16;
const BOW_NOCK_X: Record<string, number> = { arco: 5, "arco-puxado-1": 3.5, "arco-puxado-2": 1.5 };
const BOW_NOCK_Y = 7.5;

type SkinNow = { art: SkinArt; facing: Dir8; bob: number; sheet: Sheet };

// De costas a arma fica atrás do corpo, mas na frente do braço; de frente, na frente do corpo.
const weaponZ = (rig: SkinRig | null, look: Direction): number => {
  if (rig) return rig.behind ? -0.5 : 0.5;
  return look === "up" ? -1 : 1;
};

// O braço, as ombreiras e as partículas da skin neste quadro.
function placeSkinExtras(parts: SkinParts, frames: Frames, rig: SkinRig, skin: SkinNow, armor: ArmorLook | undefined, now: number): void {
  drawArms(parts.arms, armWith(skin.art, armor), rig.drawn);
  parts.arms.zIndex = rig.armZ;
  const padArt = padWith(skin.art, armor);
  parts.pads.forEach((padSprite, index) => {
    const placed = rig.pads[index];
    padSprite.visible = false;
    if (!placed || !padArt) return;
    placePad(padSprite, frames, skin.sheet, padArt, rig.behind, placed.shoulder, placed.move, now);
    padSprite.zIndex = rig.padZ;
  });
  for (const spark of parts.sparks) spark.visible = false;
  if (skin.art.particles) placeParticles(parts.sparks, frames, skin.sheet, skin.art.particles, skin.facing, now);
}

type SkinRig = { hand: SkinPoint; rest: SkinPoint; behind: boolean; drawn: DrawnArm[]; armZ: number; padZ: number; pads: { shoulder: SkinPoint; move: SkinPoint }[] };
type HeldWeapon = { art: WeaponArt; pose: WeaponPose; back: number; bow: ReturnType<typeof drawPose> | null };
type RigInput = { art: SkinArt; arm: ArmArt; facing: Dir8; bob: number; aim: number; u: number | null; spinning: boolean; weapon: HeldWeapon | null; now: number; phase: number };

function rigSkin({ art, arm, facing, bob, aim, u, spinning, weapon, now, phase }: RigInput): SkinRig {
  const scale = SKIN_SCALE;
  const spec = art.hand[facing];
  const rad = (aim * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  // De frente ou de costas a arma vai na mão do lado da mira (sem atravessar o corpo).
  const side = spec.either && cos < 0 ? -1 : 1;
  const rest = { x: spec.x * side * scale, y: (spec.y + bob) * scale };
  const shoulder = { x: rest.x, y: (arm.shoulderY + bob) * scale };
  const [upper, fore, reach] = [arm.upper * scale, arm.fore * scale, arm.maxReach * scale];
  const sway = idleSway(now, phase);
  let want: SkinPoint;
  if (!weapon) {
    if (u !== null && !spinning) {
      // O braço inteiro vai até o ponto do golpe (1 célula à frente do corpo) e volta; a conta é em pixels da arte.
      const hit = { x: (cos * PUNCH_REACH_PX) / scale, y: shoulder.y / scale + (sin * PUNCH_REACH_PX) / scale };
      const fist = punchHand({ x: shoulder.x / scale, y: shoulder.y / scale }, { x: rest.x / scale, y: rest.y / scale }, hit, aim, u);
      want = { x: fist.x * scale, y: fist.y * scale };
    } else want = { x: rest.x + sway.x * scale, y: rest.y + sway.y * scale };
  } else {
    const { pose, back, bow } = weapon;
    want = { x: rest.x + pose.dx - cos * back + (bow?.shake.x ?? 0), y: rest.y + pose.dy - sin * back + (bow?.shake.y ?? 0) };
    if (pose.dx === 0 && pose.dy === 0 && back === 0 && u === null && !bow) want = { x: want.x + sway.x * scale, y: want.y + sway.y * scale };
  }
  const solved = solveArm(shoulder.x, shoulder.y, want.x, want.y, upper, fore, spec.x * side < 0 ? -1 : 1, reach);
  const hand = { x: solved.handX, y: solved.handY };
  const drawn: DrawnArm[] = [{ shoulderX: shoulder.x, shoulderY: shoulder.y, solved }];
  const pads = [{ shoulder, move: { x: hand.x - rest.x, y: hand.y - rest.y } }];

  // Puxando o arco, a outra mão vai até o encaixe da flecha (onde a corda faz o "V"); senão fica parada ao lado do corpo.
  let string: SkinPoint | null = null;
  if (weapon?.bow) {
    const { art: item, pose, bow } = weapon;
    const across = pose.flipY ? -1 : 1;
    const [ox, oy] = [((BOW_NOCK_X[bow.frame] ?? 5) - item.grip.x) * pose.scale, (BOW_NOCK_Y - item.grip.y) * pose.scale * across];
    const [rc, rs] = [Math.cos(pose.rotation), Math.sin(pose.rotation)];
    string = { x: hand.x + ox * rc - oy * rs, y: hand.y + ox * rs + oy * rc };
  }
  const off = spec.either ? { x: -spec.x * side, y: spec.y } : art.offHand[facing];
  if (off || string) {
    const offX = off ? off.x * scale : shoulder.x - side * 2 * scale;
    const offSolved = string
      ? solveArm(offX, shoulder.y, string.x, string.y, upper, fore, string.x < offX ? -1 : 1, reach)
      : solveArm(offX, shoulder.y, offX, ((off?.y ?? 0) + bob) * scale, upper, fore, (off?.x ?? 0) < 0 ? -1 : 1);
    drawn.push({ shoulderX: offX, shoulderY: shoulder.y, solved: offSolved });
    if (off) pads.push({ shoulder: { x: offX, y: shoulder.y }, move: string ? { x: string.x - offX, y: string.y - (off.y + bob) * scale } : { x: 0, y: 0 } });
  }
  const behind = facing.startsWith("cima");
  const lift = art.armLift ? 0.5 : 0;
  return { hand, rest, behind, drawn, armZ: behind && art.armBehind ? -1.05 : 0.55 + lift, padZ: 1.6 + lift, pads };
}


export function createActors(PIXI: Pixi, layer: Container, frames: Frames) {
  layer.sortableChildren = true;
  const actors = new Map<string, Actor>();
  // Torres à vista na última view: o boneco sobe nelas aos poucos (tower-lift.ts).
  let pairs: TowerPair[] = [];

  function make(sprite: SpriteState, self: boolean): Actor {
    const box = new PIXI.Container();
    box.sortableChildren = true;
    const roofShadow = new PIXI.Graphics().ellipse(0, -1, 6, 2.5).fill({ color: 0x000000, alpha: 0.4 });
    const body = new PIXI.Sprite();
    body.anchor.set(0.5, 1);
    const weapon = new PIXI.Sprite();
    const { slash, fist, pop } = createMeleeEffects(PIXI);
    const { hurtGlow, hurtSpark } = createHurtParts(PIXI);
    const deathPuff = createDeathPuff(PIXI);
    // Clarão do tiro: o desenho sai da boca do cano, virado para a mira.
    const flash = new PIXI.Sprite();
    flash.anchor.set(0, 0.5);
    flash.zIndex = 2;
    const whirl = createWhirl(PIXI);
    const { axeSlash, axeDust } = createAxeSwing(PIXI);
    const banner = new PIXI.Sprite();
    banner.anchor.set(0.3, 1);
    banner.visible = false;
    const bubbles = new PIXI.Sprite();
    bubbles.anchor.set(0.5, 1);
    bubbles.visible = false;
    bubbles.zIndex = 4;
    const skin = createSkinParts(PIXI);
    box.addChild(roofShadow, body, deathPuff, hurtGlow, hurtSpark, weapon, fist, pop, flash, slash, whirl, axeSlash, axeDust, banner, bubbles, skin.arms, ...skin.pads, ...skin.sparks);
    layer.addChild(box);
    const now = performance.now();
    const { steps, punches, dashes, purchases } = sprite;
    return {
      self, name: sprite.username, floor: 0, sprite, box, body, deathPuff, diedAt: -Infinity, spinSoundAt: -Infinity, rel: { dx: 0, dy: 0 }, hurtGlow, hurtSpark, weapon, fist, pop, flash, slash, combo: 0, whirl, axeSlash, axeDust, banner, roofShadow, bubbles, skin, bodyScale: 1, animating: false,
      seen: { steps, punches, dashes, purchases, heals: sprite.heals ?? 0, health: sprite.health },
      at: { step: -Infinity, punch: -Infinity, dash: -Infinity, purchase: now - PURCHASE_GLOW_MS, heal: -Infinity, hurt: -Infinity },
    };
  }

  // Dash da Espada: o risco, as sombras e o corte da chegada (dash-scene.ts). Devolve true enquanto anima.
  function showDash(actor: Actor, at: Point, now: number): boolean {
    const from = actor.sprite.dashFrom;
    const fresh = now - actor.at.dash < DASH_FX_MS && from !== undefined && !actor.sprite.dummy;
    if (!fresh && !actor.dashFx) return false;
    actor.dashFx ??= createDashFx(PIXI, layer);
    const feet = (cell: Point) => ({ x: (cell.x + 0.5) * TILE_PX, y: (cell.y + 0.8) * TILE_PX });
    const hero = feet(at);
    return placeDashFx(actor.dashFx, frames, now, actor.at.dash, feet(from ?? at), hero, actor.sprite.dashAngle ?? 0, actor.body.texture, actor.floor * 10_000 + hero.y, actor.bodyScale);
  }

  return {
    // Uma view nova: quem apareceu, quem saiu e o que cada um acabou de fazer.
    sync(view: PlayerView, now: number) {
      const me = view.selfAt;
      const relOf = (at?: Point) => (me && at ? { dx: at.x - me.x, dy: at.y - me.y } : { dx: 0, dy: 0 });
      const present = [{ sprite: view.self, self: true, floor: view.selfFloor ?? 0, rel: relOf() }, ...view.players.map((p) => ({ sprite: p, self: false, floor: p.floor ?? 0, rel: relOf(p.at) }))];
      const names = new Set(present.map(({ sprite }) => sprite.username));
      for (const [name, actor] of actors) {
        if (names.has(name)) continue;
        actor.box.destroy({ children: true });
        if (actor.dashFx) destroyDashFx(actor.dashFx);
        actors.delete(name);
      }
      pairs = towerPairs(view);
      for (const { sprite, self, floor, rel } of present) {
        const actor = actors.get(sprite.username) ?? make(sprite, self);
        actors.set(sprite.username, actor);
        const { seen, at } = actor;
        if (sprite.steps !== seen.steps) at.step = now;
        if (sprite.punches !== seen.punches) {
          actor.combo = nextComboMove(actor.combo, now - at.punch);
          at.punch = now;
        }
        if (sprite.dashes !== seen.dashes) at.dash = now;
        if (sprite.purchases !== seen.purchases) at.purchase = now;
        if ((sprite.heals ?? 0) !== seen.heals) at.heal = now;
        if (sprite.health < seen.health) at.hurt = now;
        if (sprite.dead && !actor.sprite.dead) actor.diedAt = now;
        playActorSounds(actor.sprite, sprite, self, rel);
        if (sprite.spinning && now - actor.spinSoundAt >= SPIN_SOUND_MS) {
          actor.spinSoundAt = now;
          playSpinSound(rel);
        }
        actor.seen = { steps: sprite.steps, punches: sprite.punches, dashes: sprite.dashes, purchases: sprite.purchases, heals: sprite.heals ?? 0, health: sprite.health };
        Object.assign(actor, { sprite, floor, self, rel });
      }
    },

    // A cada quadro: quadro do corpo, arma e posição. Devolve true se algo mudou na tela.
    // `pixel`: quanto do mundo (px da arte) vale um pixel da tela.
    update(now: number, frame: ActorFrame, pixel = 1): boolean {
      const snap = (value: number) => Math.round(value / pixel) * pixel;
      let changed = false;
      for (const actor of actors.values()) {
        const { sprite, box, body, weapon, flash } = actor;
        const at = actor.self ? frame.self : frame.others.get(actor.name);
        box.visible = at !== null && at !== undefined;
        if (!at) continue;
        changed = showDash(actor, at, now) || changed;

        if (sprite.dummy) {
          changed = showDummy(actor, frames, at, now, snap) || changed;
          continue;
        }
        if (sprite.dead) {
          changed = showTomb(actor, frames, at, snap, now) || changed;
          continue;
        }
        const art = weaponArt(sprite.weapon, sprite.weaponType);
        const swinging = art?.motion === "swing";
        const heavy = art?.frame === "machado";
        const swingMs = heavy ? AXE_SWING_MS : SWING_MS;
        const punchMs = swinging ? swingMs : PUNCH_MS;
        // Girando com o machado: o corpo e a arma rodam juntos (spinPose).
        const spin = sprite.spinning ? spinPose(now) : null;
        const punching = now - actor.at.punch < punchMs;
        const u = punching ? (now - actor.at.punch) / punchMs : null;
        const dashing = now - actor.at.dash < DASH_MS;
        const glowing = now - actor.at.purchase < PURCHASE_GLOW_MS;
        // Durante o golpe o boneco olha para o bloco atingido; depois, para a mira.
        const hitAngle = punching ? sprite.hitAngle : undefined;
        const aim = spin?.angle ?? hitAngle ?? aimOf(actor, frame);
        const look = spin?.look ?? (hitAngle === undefined ? lookDirection(sprite, actor.self ? frame.lookAngle : undefined) : directionForAngle(hitAngle));

        // Skin nova: o corpo vem da folha da skin (8 direções, sem braço). Se a folha ainda não chegou, vale o aventureiro.
        const skinArt = artOf(sprite.skin);
        const facing8 = dir8(aim);
        const skinFrame = skinArt ? skinBodyFrame(skinArt, facing8, now - actor.at.step < WALK_MS, now) : null;
        const skinSheetNow = skinArt ? skinBodySheet(skinArt, sprite.team, sprite.armor) : null;
        const skinTexture = skinFrame && skinSheetNow ? frames(skinSheetNow, skinFrame.name) : null;
        const skin = skinArt && skinTexture && skinFrame && skinSheetNow ? { art: skinArt, facing: facing8, bob: skinFrame.bob, sheet: skinSheetNow } : null;
        const texture = skinTexture ?? frames(heroSheet(sprite.team, sprite.armor), bodyFrame(look, now, actor.at.step));
        if (texture && body.texture !== texture) {
          body.texture = texture;
          changed = true;
        }
        // Golpe de espada: o boneco avança um pouco na direção do golpe.
        const lunge = swinging && u !== null && !dashing ? swingLunge(u, heavy) : 0;
        const lungeRad = (aim * Math.PI) / 180;
        // No pixel da TELA, não no da arte (~3 px na tela): anda liso como a câmera, sem tremer na diagonal.
        const x = snap((at.x + 0.5) * TILE_PX + Math.cos(lungeRad) * lunge);
        const y = snap((at.y + 0.8) * TILE_PX + Math.sin(lungeRad) * lunge);
        box.position.set(x, y - (actor.floor === 1 ? liftPxAt(pairs, at.x, at.y) : 0));
        box.zIndex = actor.floor * 10_000 + y;
        box.scale.set(actor.floor === 1 ? 1.12 : 1);
        actor.roofShadow.visible = actor.floor === 1;
        body.tint = glowing ? 0xd9b8ff : 0xffffff;
        body.alpha = dashing ? 0.85 : 1;
        const bodyScale = skin ? SKIN_SCALE : 1;
        actor.bodyScale = bodyScale;
        body.scale.set((dashing ? 1.15 : 1) * bodyScale, bodyScale);
        body.position.y = 0;
        actor.deathPuff.visible = false;
        const hurting = placeHurt(actor, frames, body, now - actor.at.hurt);
        actor.hurtGlow.scale.set(bodyScale);

        // Arco puxando: o quadro da corda, a mão vindo para trás e, no máximo, tremendo.
        if (!sprite.drawing) actor.drawSeen = undefined;
        else actor.drawSeen ??= now;
        const drawSince = actor.self ? frame.selfDrawSince : actor.drawSeen;
        const bow = art?.frame === "arco" && drawSince !== null && drawSince !== undefined ? drawPose(now - drawSince) : null;
        const pose = art ? weaponPose(art, aim, spin ? null : u, actor.combo) : null;
        // No giro o machado vai esticado para fora, na ponta do braço. Puxando o arco, o braço estica: o arco vai para a
        // frente do corpo (a corda em "V" fica à mostra).
        const back = -(bow ? 4 + bow.pull : 0) - (spin ? 5 : 0);
        // Aventureiro: a mão é a fixa do desenho. Skin nova: o braço é desenhado aqui e leva a mão (e a arma).
        const rig = skin ? rigSkin({ art: skin.art, arm: armWith(skin.art, sprite.armor), facing: skin.facing, bob: skin.bob, aim, u: punching ? u : null, spinning: spin !== null, weapon: art && pose ? { art, pose, back, bow } : null, now, phase: (actor.name.length % 8) / 8 }) : null;
        const hand = rig ? rig.hand : HAND[look];
        // Correndo com a bandeira: o mastro na mão, o pano tremulando e inclinado para trás.
        placeBanner(actor.banner, frames, sprite.carryingFlag, rig ? rig.rest : hand, look, now);
        weapon.visible = art !== null && !sprite.carryingFlag;
        flash.visible = false;
        placeSwordSlash(actor.slash, frames, art?.frame === "espada" && !dashing ? u : null, actor.combo, hand, lungeRad);
        placePunch(actor, frames, art === null ? u : null, hand, lungeRad);
        // Com braço próprio, quem vai à frente é o punho da skin: do soco fica só o estalo, em cima dele.
        if (rig) {
          actor.fist.visible = false;
          if (actor.pop.visible) actor.pop.position.set(hand.x, hand.y);
        }
        placeWhirl(actor.whirl, frames, spin);
        placeAxeSwing(actor, frames, heavy && u !== null && !dashing && !spin ? u : null, hand, lungeRad);
        if (art && pose) {
          const itemTexture = frames(SHEETS.itens, bow?.frame ?? art.frame);
          if (itemTexture) weapon.texture = itemTexture;
          weapon.anchor.set(art.grip.x / 16, art.grip.y / 16);
          if (rig) weapon.position.set(hand.x, hand.y);
          else weapon.position.set(hand.x + pose.dx - Math.cos(lungeRad) * back + (bow?.shake.x ?? 0), hand.y + pose.dy - Math.sin(lungeRad) * back + (bow?.shake.y ?? 0));
          weapon.rotation = pose.rotation;
          weapon.scale.set(pose.scale, pose.flipY ? -pose.scale : pose.scale);
          weapon.tint = glowing ? 0xd9b8ff : 0xffffff;
          weapon.zIndex = weaponZ(rig, look);
          const tip = gunTip(art, aim, u, look, rig ? hand : undefined);
          if (tip && u !== null && u * PUNCH_MS < MUZZLE_MS) {
            flash.texture = frames(SHEETS.tiros, muzzleFrame(art.frame, u * PUNCH_MS)) ?? flash.texture;
            flash.position.set(tip.x, tip.y);
            flash.rotation = pose.rotation;
            flash.visible = true;
          }
        }
        // Braço, ombreiras e partículas da skin, por cima do corpo e da arma (de costas, o braço fica atrás do corpo).
        if (rig && skin) placeSkinExtras(actor.skin, frames, rig, skin, sprite.armor, now);
        else hideSkinParts(actor.skin);
        // be40: curado há pouco: as bolhas verdes sobem em volta do boneco.
        const bubbleFrame = healBubbleFrame(now - actor.at.heal);
        const bubbleTexture = bubbleFrame ? frames(SHEETS.bolhasCura, bubbleFrame) : null;
        actor.bubbles.visible = bubbleTexture !== null;
        if (bubbleTexture) actor.bubbles.texture = bubbleTexture;
        // Skin nova: o braço balança parado e as partículas rodam, então a tela se redesenha a cada quadro.
        const animating = hurting || punching || dashing || glowing || spin !== null || bow !== null || sprite.carryingFlag !== undefined || bubbleFrame !== null || skin !== null;
        changed ||= animating || actor.animating;
        actor.animating = animating;
      }
      return changed;
    },
  };
}
