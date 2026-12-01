"use client";

import { useViewBox } from "@/app/hooks/use-view-box";

// Cobre de preto tudo o que passa da caixa visível (16:9 no máximo, igual para todos),
// para ninguém ver mais do mundo por ter uma tela mais larga ou mais alta. Um buraco
// transparente na caixa e uma sombra enorme em volta: sem peças soltas para alinhar.
export function ViewportMask() {
  const { ref, box } = useViewBox();
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      {box.cell > 0 && <div data-view-box className="shadow-[0_0_0_100vmax_var(--color-cave-void)]" style={{ width: box.widthCells * box.cell, height: box.heightCells * box.cell }} />}
    </div>
  );
}
