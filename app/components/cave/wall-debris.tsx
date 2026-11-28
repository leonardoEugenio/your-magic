// Destroços da parede que acabou de quebrar: pedaços que voam para fora e somem.
const PIECES = [
  { x: "-60%", y: "-60%" },
  { x: "60%", y: "-50%" },
  { x: "-50%", y: "60%" },
  { x: "55%", y: "55%" },
];

export function WallDebris() {
  return (
    <span className="pointer-events-none absolute inset-0">
      {PIECES.map((piece) => (
        <span
          key={`${piece.x}${piece.y}`}
          data-part="debris"
          className="wall-debris absolute left-1/2 top-1/2 h-1/3 w-1/3 bg-stone-600"
          style={{ "--debris-x": piece.x, "--debris-y": piece.y } as React.CSSProperties}
        />
      ))}
    </span>
  );
}
