"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DashEffect } from "@/app/components/cave/dash-effect";
import { HealthBar } from "@/app/components/cave/health-bar";
import { SpriteFace } from "@/app/components/cave/sprite-face";
import { directionForAngle } from "@/app/game/grid";
import { WeaponGlyph } from "@/app/components/cave/weapon-glyph";
import type { Direction, SpriteState } from "@/app/types/cave";
import type { WeaponType } from "@/app/types/weapon";

type Pose = "parado" | "andando" | "batendo" | "dash";

// Quanto tempo cada pose dura depois do último passo/soco (ASM-022).
const WALK_MS = 250;
const PUNCH_MS = 200;
// Brilho roxo quando uma arma fica pronta (ASM-034).
const FORGE_MS = 600;
// Dash da Espada/Picareta e clarão do tiro da Pistola (be15).
const DASH_MS = 220;
const MUZZLE_MS = 90;

// Fica `true` por `durationMs` sempre que `trigger` muda, e continua ligado
// enquanto ele seguir mudando (segurar a tecla). Na primeira renderização fica
// desligado: o boneco que acabou de aparecer não está andando nem batendo.
function useFlash(trigger: number, durationMs: number): boolean {
  const [active, setActive] = useState(false);
  const previous = useRef(trigger);

  useEffect(() => {
    if (previous.current === trigger) return;
    previous.current = trigger;
    setActive(true);
    const timer = setTimeout(() => setActive(false), durationMs);
    return () => clearTimeout(timer);
  }, [trigger, durationMs]);

  return active;
}

// Até onde o braço vai no soco: uma célula inteira (20 unidades) à frente.
const REACH: Record<Direction, [number, number]> = {
  up: [0, -20],
  down: [0, 20],
  left: [-20, 0],
  right: [20, 0],
};

// Alcance na direção exata do golpe (be21), em qualquer ângulo; sem golpe, o
// da direção para onde o boneco olha.
function reachFor(look: Direction, hitAngle: number | undefined): [number, number] {
  if (hitAngle === undefined) return REACH[look];
  const radians = (hitAngle * Math.PI) / 180;
  return [Math.round(Math.cos(radians) * 20), Math.round(Math.sin(radians) * 20)];
}

const INK = "#111827";
const SKIN = "#fcd34d";

type WeaponArmProps = { handX: number; facing: Direction; hitAngle?: number; weapon: string | null; weaponType: WeaponType | null };

// Braço que segura a arma: no golpe ele vai até o bloco atingido e volta (CSS).
function WeaponArm({ handX, facing, hitAngle, weapon, weaponType, shooting }: WeaponArmProps & { shooting: boolean }) {
  const [reachX, reachY] = reachFor(facing, hitAngle);
  const reach = { "--reach-x": reachX, "--reach-y": reachY } as CSSProperties;
  // O cano aponta para o lado em que o boneco olha (para cima/baixo, a direita).
  const muzzleX = facing === "left" ? handX - 2 : handX + 4;
  return (
    <g data-part="arm-weapon" className="sprite-arm" style={reach}>
      <rect x={handX - 1.5} y={9} width={3} height={4} fill="#f59e0b" />
      <WeaponGlyph handX={handX} weapon={weapon} weaponType={weaponType} />
      {shooting && (
        <g data-part="muzzle-flash" className="muzzle-flash">
          <circle cx={muzzleX} cy={12} r={2.8} fill="#fbbf24" opacity={0.55} />
          <polygon
            points={`${muzzleX - 1.6},12 ${muzzleX},10 ${muzzleX + 1.6},12 ${muzzleX},14`}
            fill="#fff7d6"
          />
        </g>
      )}
    </g>
  );
}

const FACING_ANGLE: Record<Direction, number> = { right: 0, down: 90, left: 180, up: -90 };

// `lookAngle`: mira de quem desenha o próprio boneco (mais rápida que a do servidor).
type SpriteProps = { sprite: SpriteState; self?: boolean; lookAngle?: number };

// Para onde o rosto olha (be15): a direção mais próxima da mira. Sem mira, a
// direção do passo, como antes.
export function lookDirection(sprite: SpriteState, lookAngle = sprite.lookAngle): Direction {
  return lookAngle === undefined ? sprite.facing : directionForAngle(lookAngle);
}

export function PlayerSprite({ sprite, self = false, lookAngle }: SpriteProps) {
  const walking = useFlash(sprite.steps, WALK_MS);
  const punching = useFlash(sprite.punches, PUNCH_MS);
  const forging = useFlash(sprite.forges, FORGE_MS);
  const dashing = useFlash(sprite.dashes, DASH_MS);
  const shooting = useFlash(sprite.punches, MUZZLE_MS) && sprite.weapon === "Pistola";
  let pose: Pose = "parado";
  if (dashing) pose = "dash";
  else if (punching) pose = "batendo";
  else if (walking) pose = "andando";

  // As pernas trocam de lugar a cada passo e, andando, alternam em ciclo (CSS).
  const legsSwapped = sprite.steps % 2 === 1;
  // Rosto, faixa e braço olham para a mira; as pernas seguem o passo, então
  // dá para andar "de costas" (be15).
  // Durante o golpe o boneco vira para o bloco atingido (be21); depois volta
  // a olhar para a mira.
  const hitAngle = punching ? sprite.hitAngle : undefined;
  const look = hitAngle === undefined ? lookDirection(sprite, lookAngle) : directionForAngle(hitAngle);
  // A mão da arma é a do lado para onde olha; para cima ou baixo, a da direita.
  const handX = look === "left" ? 2.5 : 17.5;
  const bandColor = sprite.team === "vermelho" ? "#dc2626" : "#2563eb";

  return (
    <span
      className={`sprite relative flex h-full w-full items-center justify-center ${walking ? "sprite-walking" : ""} ${punching ? "sprite-punching" : ""} ${forging ? "sprite-forging" : ""} ${dashing ? "sprite-dashing" : ""}`}
      data-player={self ? "self" : "other"}
      data-facing={sprite.facing}
      data-look={look}
      data-pose={pose}
      data-weapon={sprite.weapon ?? ""}
      data-weapon-type={sprite.weaponType ?? ""}
      data-forging={forging ? "true" : undefined}
      data-team={sprite.team}
      data-punches={sprite.punches}
    >
      {/* key = nº de dashes: cada dash recomeça a animação */}
      {dashing && <DashEffect key={sprite.dashes} angle={sprite.dashAngle ?? FACING_ANGLE[sprite.facing]} bandColor={bandColor} />}
      <span className="pointer-events-none absolute bottom-full z-10 flex w-full flex-col items-center gap-px">
        <span className="whitespace-nowrap rounded bg-black/60 px-1 text-[10px] leading-tight text-white">{sprite.username}</span>
        <span className="block w-4/5">
          <HealthBar health={sprite.health} variant="sprite" />
        </span>
      </span>
      <svg viewBox="0 0 20 20" className="sprite-body h-full w-full overflow-visible" role="img" aria-label={self ? "Você" : sprite.username}>
        <rect data-part="leg" className="sprite-leg-a" x={5} y={legsSwapped ? 17 : 15} width={4} height={3} fill={INK} />
        <rect data-part="leg" className="sprite-leg-b" x={11} y={legsSwapped ? 15 : 17} width={4} height={3} fill={INK} />
        <g data-part="torso" className="sprite-torso">
          <rect data-part="body" x={4} y={4} width={12} height={12} fill="#fde68a" stroke={INK} strokeWidth={1} />
          <rect data-part="band" x={4} y={4} width={12} height={look === "up" ? 4 : 3} fill={bandColor} />
          <SpriteFace facing={look} />
          <rect data-part="arm" x={look === "left" ? 16 : 1} y={9} width={3} height={4} fill={SKIN} />
{/* key = nº de golpes: cada golpe recomeça a animação, mesmo segurando Espaço */}
          <WeaponArm
            key={sprite.punches}
            handX={handX}
            facing={look}
            hitAngle={hitAngle}
            weapon={sprite.weapon}
            weaponType={sprite.weaponType}
            shooting={shooting}
          />
        </g>
      </svg>
    </span>
  );
}
