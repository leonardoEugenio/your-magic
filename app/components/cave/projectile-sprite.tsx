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
  // A bala da Pistola (be15) tem cabeça brilhante e rastro luminoso; a flecha segue igual.
  const isBullet = projectile.weapon === "Pistola";
  return (
    <svg
      viewBox="0 0 20 20"
      role="img"
      aria-label="Projétil"
      data-projectile={projectile.weaponType}
      data-variant={isBullet ? "bala" : undefined}
      data-direction={projectile.direction}
      className="pointer-events-none absolute inset-0 overflow-visible h-full w-full"
      style={{ transform: `translate(${offsetX * 100}%, ${offsetY * 100}%) rotate(${projectile.angle ?? ROTATION[projectile.direction]}deg)` }}
    >
      <ProjectileShape weaponType={projectile.weaponType} color={color} isBullet={isBullet} />
    </svg>
  );
}

function ProjectileShape({ weaponType, color, isBullet }: { weaponType: WeaponType; color: string; isBullet: boolean }) {
  if (isBullet) {
    return (
      <g data-part="bullet">
        <defs>
            <linearGradient id="bullet-trail" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#fde68a" stopOpacity={0} />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity={0.9} />
            </linearGradient>
        </defs>
        <rect data-part="bullet-trail" x={-40} y={9.1} width={53} height={1.8} rx={0.9} fill="url(#bullet-trail)" />
        <circle data-part="projectile-glow" cx={14} cy={10} r={4.5} fill="#fbbf24" opacity={0.5} />
        <ellipse cx={14} cy={10} rx={2} ry={1.2} fill="#fff7d6" />
      </g>
    );
  }
  if (weaponType === "projetil") {
    return (
      <g stroke={color} strokeWidth={1.4}>
        <line data-part="arrow-trail" x1={-14} y1={10} x2={4} y2={10} stroke="#f3f4f6" strokeOpacity={0.5} strokeWidth={1} />
        <circle data-part="projectile-glow" cx={14} cy={10} r={4.5} fill="#f3f4f6" stroke="none" opacity={0.4} />
        <line x1={4} y1={10} x2={16} y2={10} />
        <path d="M 16 10 L 13 8 M 16 10 L 13 12" fill="none" />
      </g>
    );
  }
  return <circle cx={11} cy={10} r={weaponType === "explosiva" ? 4 : 3} fill={color} opacity={0.9} />;
}
