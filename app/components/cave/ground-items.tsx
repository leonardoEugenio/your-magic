import { WeaponIcon } from "@/app/components/cave/item-icon";
import type { PlayerView } from "@/app/types/cave";

const cells = (n: number) => `calc(var(--cell) * ${n})`;
// Tamanho do ícone do item no chão, em células (menor que o da barra).
const SIZE = 0.6;

// Itens largados no chão (tecla G): o ícone da arma, pequeno e com um brilho, na célula onde caíram.
// Quem passar por cima pega (o servidor decide). Presos ao mapa, como o C4.
export function GroundItems({ view }: { view: PlayerView }) {
  const { origin, groundItems = [] } = view;
  return (
    <>
      {groundItems.map(({ id, x, y, name, weaponType }) => (
        <div
          key={`ground-${id}`}
          data-ground-item={name}
          className="absolute drop-shadow-[0_0_3px_rgba(251,191,36,0.9)]"
          style={{ left: cells(origin.x + x + 0.5 - SIZE / 2), top: cells(origin.y + y + 0.5 - SIZE / 2), width: cells(SIZE), height: cells(SIZE) }}
        >
          <WeaponIcon name={name} type={weaponType} className="h-full w-full" />
        </div>
      ))}
    </>
  );
}
