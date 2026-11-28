// C4 plantado: bloco de explosivo com fio e luz vermelha, em pixel art.
export function C4Sprite() {
  return (
    <svg
      data-c4
      viewBox="0 0 16 16"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <rect x={3} y={6} width={10} height={7} fill="#1c1326" />
      <rect x={4} y={7} width={8} height={5} fill="#6b7a3a" />
      <rect x={4} y={7} width={8} height={1} fill="#8fa04e" />
      <rect x={7} y={4} width={1} height={2} fill="#d9cfe6" />
      <rect x={10} y={9} width={2} height={2} fill="#ff3b30" />
    </svg>
  );
}
