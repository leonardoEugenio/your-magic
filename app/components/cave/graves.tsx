import { ItemIcon } from "@/app/components/cave/item-icon";
import type { PlayerView } from "@/app/types/cave";

const cells = (n: number) => `calc(var(--cell) * ${n})`;

// be54: lápides de quem já renasceu, presas ao mapa onde o dono caiu (a de quem ainda está morto é o próprio
// boneco caído, desenhado pelo PixiJS). O mesmo desenho da lápide do boneco (folha itens, quadro "lapide").
export function Graves({ view }: { view: PlayerView }) {
  const { origin, graves = [] } = view;
  return (
    <>
      {graves.map(({ id, x, y, owner }) => (
        <div
          key={`grave-${id}`}
          data-grave={owner}
          title={`Lápide de ${owner}`}
          className="absolute"
          style={{ left: cells(origin.x + x), top: cells(origin.y + y), width: cells(1), height: cells(1) }}
        >
          <ItemIcon frame="lapide" className="h-full w-full" />
        </div>
      ))}
    </>
  );
}
