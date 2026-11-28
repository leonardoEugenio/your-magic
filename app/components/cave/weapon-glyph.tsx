import type { WeaponType } from "@/app/types/weapon";

const INK = "#111827";

type WeaponGlyphProps = { handX: number; weapon: string | null; weaponType: WeaponType | null };

// Desenho pequeno da arma na mão (unidades do viewBox 20 × 20 do boneco).
// O soco é o punho; as armas criadas ganham um desenho por tipo.
export function WeaponGlyph({ handX, weapon, weaponType }: WeaponGlyphProps) {
  if (!weapon || !weaponType) return null;
  if (weapon === "soco") {
    return <circle data-part="fist" className="sprite-fist" cx={handX} cy={13} r={2.2} fill="#f59e0b" stroke={INK} strokeWidth={0.6} />;
  }

  const common = { "data-part": `weapon-${weaponType}`, className: "sprite-fist" };
  if (weapon === "Pistola") {
    // Pistola (be15): cano e cabo; o clarão do tiro sai da ponta do cano.
    return (
      <g {...common} data-weapon-glyph="pistola">
        <rect x={handX - 1} y={11.2} width={4.2} height={1.6} fill="#374151" stroke={INK} strokeWidth={0.3} />
        <rect x={handX - 1} y={12.4} width={1.4} height={2.4} fill="#1f2937" />
      </g>
    );
  }
  switch (weaponType) {
    case "corpo_a_corpo":
      // Lâmina reta saindo da mão.
      return (
        <g {...common}>
          <rect x={handX - 0.6} y={5} width={1.2} height={8} fill="#cbd5e1" stroke={INK} strokeWidth={0.4} />
          <rect x={handX - 1.8} y={12.5} width={3.6} height={1} fill={INK} />
        </g>
      );
    case "projetil":
      // Arco com flecha.
      return (
        <g {...common}>
          <path d={`M ${handX - 1} 9 Q ${handX + 2.5} 13 ${handX - 1} 17`} fill="none" stroke="#92400e" strokeWidth={0.8} />
          <line x1={handX - 1} y1={13} x2={handX + 3} y2={13} stroke={INK} strokeWidth={0.6} />
        </g>
      );
    case "explosiva":
      // Bomba com pavio.
      return (
        <g {...common}>
          <circle cx={handX} cy={13.5} r={2} fill={INK} />
          <line x1={handX + 1} y1={11.8} x2={handX + 2} y2={10.5} stroke="#f97316" strokeWidth={0.6} />
        </g>
      );
    case "raio":
      // Raio em zigue-zague.
      return (
        <polyline
          {...common}
          points={`${handX - 1},9 ${handX + 1},11.5 ${handX - 0.5},12.5 ${handX + 1.5},15.5`}
          fill="none"
          stroke="#facc15"
          strokeWidth={0.9}
        />
      );
    case "area":
      // Orbe que irradia.
      return (
        <g {...common}>
          <circle cx={handX} cy={13} r={2} fill="#a855f7" opacity={0.8} />
          <circle cx={handX} cy={13} r={3} fill="none" stroke="#a855f7" strokeWidth={0.4} />
        </g>
      );
  }
}
