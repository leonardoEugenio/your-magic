"use client";

import { VIEW_BOX_STYLE } from "@/app/lib/view-box";

// Cobre de preto tudo o que passa da caixa 16:9 visível (view-box.ts), para ninguém ver mais
// do mundo por ter uma tela mais larga ou mais alta. Num monitor 16:9 a caixa é a tela
// inteira e isto não cobre nada. Um buraco transparente e uma sombra enorme em volta.
export function ViewportMask() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 grid place-items-center">
      <div className="shadow-[0_0_0_100vmax_var(--color-cave-void)]" style={VIEW_BOX_STYLE} />
    </div>
  );
}
