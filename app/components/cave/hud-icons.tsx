// Ícones de pixel art do HUD (paleta em design.md). Só desenho: sem regra de jogo.

type IconProps = { className?: string };

const PIXEL = { shapeRendering: "crispEdges" } as const;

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

// be45: moeda dourada (área "Vender" do inventário).
export function CoinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={className} style={PIXEL}>
      <path d="M4 1 H8 V2 H10 V4 H11 V8 H10 V10 H8 V11 H4 V10 H2 V8 H1 V4 H2 V2 H4 Z" fill="#1c1326" />
      <path d="M4 2 H8 V3 H9 V4 H10 V8 H9 V9 H8 V10 H4 V9 H3 V8 H2 V4 H3 V3 H4 Z" fill="#fbbf24" />
      <path d="M5 4 H7 V5 H5 Z M5 5 H6 V7 H5 Z M5 7 H7 V8 H5 Z" fill="#b45309" />
      <rect x={4} y={3} width={1} height={1} fill="#fde68a" />
    </svg>
  );
}

// be45: lixeira (área "Jogar fora" do inventário).
export function TrashIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={className} style={PIXEL}>
      <path d="M4 0 H8 V1 H11 V3 H1 V1 H4 Z" fill="#a8a29e" />
      <path d="M2 4 H10 V11 H2 Z" fill="#78716c" />
      <path d="M4 5 H5 V10 H4 Z M7 5 H8 V10 H7 Z" fill="#44403c" />
    </svg>
  );
}
