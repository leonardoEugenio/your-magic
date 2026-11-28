import type { Direction } from "@/app/types/cave";

// Para onde fica o "atrás" do boneco no dash, em células (o rastro fica ali).
const BEHIND: Record<Direction, [number, number]> = {
  up: [0, 1],
  down: [0, -1],
  left: [1, 0],
  right: [-1, 0],
};
const SLASH_ROTATION: Record<Direction, number> = { right: 0, down: 90, left: 180, up: 270 };

// Dash (be15): duas imagens-fantasma do boneco no caminho e um corte em arco na frente.
export function DashEffect({ facing, bandColor }: { facing: Direction; bandColor: string }) {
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
