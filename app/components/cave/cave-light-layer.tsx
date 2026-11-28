import { lightLevel, PENUMBRA, type Visibility } from "@/app/lib/cave-light";
import { VIEW_HEIGHT, VIEW_WIDTH } from "@/app/types/cave";

const CENTER_X = Math.floor(VIEW_WIDTH / 2);
const CENTER_Y = Math.floor(VIEW_HEIGHT / 2);
// A camada de sombra desfocada vai um pouco além da janela (borda suave).
export const LIGHT_MARGIN = 2;

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// Escuridão (0 = clara, 1 = preta) de uma célula da janela.
function darkness(state: Visibility, x: number, y: number): number {
  if (state === "visivel") return 1 - lightLevel(x - CENTER_X, y - CENTER_Y);
  return state === "explorado" ? 1 - PENUMBRA : 1;
}

// Sombra da visão (coordenadas da janela), presa à tela (acompanha o boneco, que fica no centro): uma
// célula por quadrado, desfocada para a borda ficar suave.
export function CaveLightLayer({ visibility }: { visibility: (x: number, y: number) => Visibility }) {
  const shadows: { x: number; y: number; alpha: number }[] = [];
  for (let y = -LIGHT_MARGIN; y < VIEW_HEIGHT + LIGHT_MARGIN; y++) {
    for (let x = -LIGHT_MARGIN; x < VIEW_WIDTH + LIGHT_MARGIN; x++) {
      const alpha = darkness(visibility(x, y), x, y);
      if (alpha > 0) shadows.push({ x, y, alpha });
    }
  }
  return (
    <svg
      data-light-layer
      aria-hidden="true"
      className="pointer-events-none absolute z-10"
      viewBox={`${-LIGHT_MARGIN} ${-LIGHT_MARGIN} ${VIEW_WIDTH + 2 * LIGHT_MARGIN} ${VIEW_HEIGHT + 2 * LIGHT_MARGIN}`}
      style={{
        left: cells(-LIGHT_MARGIN),
        top: cells(-LIGHT_MARGIN),
        width: cells(VIEW_WIDTH + 2 * LIGHT_MARGIN),
        height: cells(VIEW_HEIGHT + 2 * LIGHT_MARGIN),
      }}
    >
      <defs>
        <filter id="cave-light-blur" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="0.45" />
        </filter>
      </defs>
      <g filter="url(#cave-light-blur)">
        {shadows.map(({ x, y, alpha }) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill="#0b0710" opacity={alpha} />
        ))}
      </g>
    </svg>
  );
}
