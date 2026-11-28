// Dash (be15): duas imagens-fantasma do boneco atrás dele, no caminho
// percorrido, e um corte em arco na frente — na direção do dash (`angle`,
// reta ou diagonal).
export function DashEffect({ angle, bandColor }: { angle: number; bandColor: string }) {
  const radians = (angle * Math.PI) / 180;
  const behindX = -Math.round(Math.cos(radians));
  const behindY = -Math.round(Math.sin(radians));
  return (
    <>
      {[1, 2].map((distance) => (
        <span
          key={distance}
          data-part="dash-trail"
          aria-hidden="true"
          className="dash-trail pointer-events-none absolute inset-0"
          style={{
            transform: `translate(${behindX * distance * 100}%, ${behindY * distance * 100}%)`,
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
        style={{ transform: `rotate(${angle}deg)` }}
      >
        <path d="M 14 1 Q 26 10 14 19" fill="none" stroke="#e0f2fe" strokeWidth={2.2} strokeLinecap="round" />
        <path d="M 15 3 Q 24 10 15 17" fill="none" stroke="#38bdf8" strokeWidth={1} strokeLinecap="round" />
      </svg>
    </>
  );
}
