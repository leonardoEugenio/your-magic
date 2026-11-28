import type { Direction, VisibleProjectile } from "@/app/types/cave";
import type { WeaponType } from "@/app/types/weapon";

// Rotação do desenho (que aponta para a direita) para cada direção do voo.
const ROTATION: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

const COLOR: Record<WeaponType, string> = {
  corpo_a_corpo: "#e5e7eb",
  projetil: "#92400e",
  explosiva: "#111827",
  raio: "#facc15",
  area: "#a855f7",
};

// Projétil voando numa célula da caverna (be08): um desenho pequeno por tipo.
export function ProjectileSprite({ projectile, offsetX = 0, offsetY = 0 }: { projectile: VisibleProjectile; offsetX?: number; offsetY?: number }) {
  const color = COLOR[projectile.weaponType];
  return (
    <svg
      viewBox="0 0 20 20"
      role="img"
      aria-label="Projétil"
      data-projectile={projectile.weaponType}
      data-direction={projectile.direction}
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) rotate(${projectile.angle ?? ROTATION[projectile.direction]}deg)` }}
    >
      {projectile.weaponType === "projetil" ? (
        <g stroke={color} strokeWidth={1.4}>
          <line x1={4} y1={10} x2={16} y2={10} />
          <path d="M 16 10 L 13 8 M 16 10 L 13 12" fill="none" />
        </g>
      ) : (
        <circle cx={11} cy={10} r={projectile.weaponType === "explosiva" ? 4 : 3} fill={color} opacity={0.9} />
      )}
    </svg>
  );
}
