# Tasks: Som da moeda na compra e da espada cortando o ar

> feature: be35-sons-moeda-espada

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-140 — Moeda na compra e espada no golpe [pendente]
- Refs: US-112, US-113, US-114, AC-344, AC-345, AC-346
- Arquivos: public/sounds, app/types/sound.ts, app/lib/sound-catalog.ts, app/game/shop.ts, app/game/melee.ts, __tests__/lib/be35-catalogo-sons.test.ts, __tests__/game/be35-sons-moeda-espada.test.ts
- Notas: copia `moeda-compra-v1` e `espada-corta-ar-b-v5` para `public/sounds/` em mono; volume pelo alvo da ASM-234.
  `buyItem` registra a moeda com `listenerId` ao comprar; `strike` registra o corte quando a arma tem dash e o golpe não é especial.
