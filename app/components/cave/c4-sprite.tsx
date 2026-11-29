import { ItemIcon } from "@/app/components/cave/item-icon";

// C4 plantado: o bloco de C4 do spritesheet de itens, piscando.
export function C4Sprite() {
  return (
    <span data-c4 className="c4-blink pointer-events-none absolute inset-0 block h-full w-full">
      <ItemIcon frame="c4" className="h-full w-full" />
    </span>
  );
}
