// Ícones de pixel art do HUD (paleta em design.md). Só desenho: sem regra de jogo.

type IconProps = { className?: string };

const PIXEL = { shapeRendering: "crispEdges" } as const;

// Cristal de matéria: losango violeta com brilho.
export function MatterIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} style={PIXEL}>
      <path d="M8 1 L14 8 L8 15 L2 8 Z" fill="#a855f7" stroke="#1c1326" strokeWidth="1" />
      <path d="M8 3 L11 8 L8 8 Z" fill="#d8b4fe" />
    </svg>
  );
}

// Seta apontando para a direita; quem usa gira com `transform`.
export function ArrowIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} style={PIXEL}>
      <path d="M1 6 H9 V2 L15 8 L9 14 V10 H1 Z" fill="#fbbf24" stroke="#1c1326" strokeWidth="1" />
    </svg>
  );
}

// "X" de fechar, em pixel art (cada quadrado é um pixel do viewBox 9 × 9).
export function CloseIcon({ className }: IconProps) {
  const diagonal = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  return (
    <svg viewBox="0 0 9 9" aria-hidden="true" className={className} style={PIXEL}>
      {diagonal.map((i) => (
        <g key={i} fill="#ede9fe">
          <rect x={i} y={i} width={1} height={1} />
          <rect x={8 - i} y={i} width={1} height={1} />
        </g>
      ))}
    </svg>
  );
}

// Sinal de "+" (usado pela barra de armas para o espaço vazio).
export function PlusIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} style={PIXEL}>
      <path d="M6 2 H10 V6 H14 V10 H10 V14 H6 V10 H2 V6 H6 Z" fill="#a855f7" stroke="#1c1326" strokeWidth="1" />
    </svg>
  );
}

// Meia-lua: metade clara, metade escura (botão da sombra da visão).
export function ShadeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={className} style={PIXEL}>
      <circle cx="8" cy="8" r="6" fill="#fde68a" stroke="#1c1326" strokeWidth="1" />
      <path d="M8 2 A6 6 0 0 1 8 14 Z" fill="#2a1f36" />
    </svg>
  );
}
