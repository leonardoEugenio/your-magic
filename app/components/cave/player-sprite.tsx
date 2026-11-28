"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { HealthBar } from "@/app/components/cave/health-bar";
import { SpriteFace } from "@/app/components/cave/sprite-face";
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

const INK = "#111827";
const SKIN = "#fcd34d";

type WeaponArmProps = { handX: number; facing: Direction; weapon: string | null; weaponType: WeaponType | null };

// Braço que segura a arma: no soco ele vai até a célula da frente e volta (CSS).
function WeaponArm({ handX, facing, weapon, weaponType, shooting }: WeaponArmProps & { shooting: boolean }) {
  const [reachX, reachY] = REACH[facing];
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

// Para onde fica o "atrás" do boneco no dash, em células (o rastro fica ali).
const BEHIND: Record<Direction, [number, number]> = {
  up: [0, 1],
  down: [0, -1],
  left: [1, 0],
  right: [-1, 0],
};
const SLASH_ROTATION: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

// Dash (be15): duas imagens-fantasma do boneco no caminho e um corte em arco na frente.
function DashEffect({ facing, bandColor }: { facing: Direction; bandColor: string }) {
  const [bx, by] = BEHIND[facing];
  return (
    <>
      {[1, 2].map((distance) => (
        <span
          key={distance}
          data-part="dash-trail"
          aria-hidden="true"
          className="dash-trail pointer-events-none absolute inset-0"
          style={{
            transform: `translate(${bx * distance * 100}%, ${by * distance * 100}%)`,
            animationDelay: `${(distance - 1) * 40}ms`,
            opacity: 0,
          }}
        >
          <svg viewBox="0 0 20 20" className="h-full w-full">
            <rect x={4} y={4} width={12} height={12} rx={2} fill={bandColor} opacity={0.5 / distance} />
          </svg>
        </span>
      ))}
      <svg
        data-part="slash"
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="dash-slash pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        style={{ transform: `rotate(${SLASH_ROTATION[facing]}deg)` }}
      >
        <path d="M 14 1 Q 26 10 14 19" fill="none" stroke="#e0f2fe" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M 15 3 Q 24 10 15 17" fill="none" stroke="#38bdf8" strokeWidth={1} strokeLinecap="round" />
      </svg>
    </>
  );
}

type SpriteProps = { sprite: SpriteState; self?: boolean };

export function PlayerSprite({ sprite, self = false }: SpriteProps) {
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
  // A mão da arma é a do lado para onde olha; para cima ou baixo, a da direita.
  const handX = sprite.facing === "left" ? 2.5 : 17.5;
  const bandColor = sprite.team === "vermelho" ? "#dc2626" : "#2563eb";

  return (
    <span
      className={`sprite relative flex h-full w-full items-center justify-center ${walking ? "sprite-walking" : ""} ${punching ? "sprite-punching" : ""} ${forging ? "sprite-forging" : ""} ${dashing ? "sprite-dashing" : ""}`}
      data-player={self ? "self" : "other"}
      data-facing={sprite.facing}
      data-pose={pose}
      data-weapon={sprite.weapon ?? ""}
      data-weapon-type={sprite.weaponType ?? ""}
      data-forging={forging ? "true" : undefined}
      data-team={sprite.team}
      data-punches={sprite.punches}
    >
      {/* key = nº de dashes: cada dash recomeça a animação */}
      {dashing && <DashEffect key={sprite.dashes} facing={sprite.facing} bandColor={bandColor} />}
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
          <rect data-part="band" x={4} y={4} width={12} height={sprite.facing === "up" ? 4 : 3} fill={bandColor} />
          <SpriteFace facing={sprite.facing} />
          <rect data-part="arm" x={sprite.facing === "left" ? 16 : 1} y={9} width={3} height={4} fill={SKIN} />
{/* key = nº de golpes: cada golpe recomeça a animação, mesmo segurando Espaço */}
          <WeaponArm
            key={sprite.punches}
            handX={handX}
            facing={sprite.facing}
            weapon={sprite.weapon}
            weaponType={sprite.weaponType}
            shooting={shooting}
          />
        </g>
      </svg>
    </span>
  );
}
