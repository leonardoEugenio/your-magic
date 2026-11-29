import { ItemIcon } from "@/app/components/cave/item-icon";

// C4 plantado: a bomba do spritesheet de itens, com o pavio piscando.
export function C4Sprite() {
  return (
    <span data-c4 className="c4-blink pointer-events-none absolute inset-0 block h-full w-full">
      <ItemIcon frame="bomba" className="h-full w-full" />
    </span>
  );
}
