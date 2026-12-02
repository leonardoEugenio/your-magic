# Tasks: Balanço da Espada e do Machado

> feature: be46-balanco-espada-machado

## T-188 — Números da Espada e do Machado, dano do dash e velocidade no giro [concluida]
- Refs: US-152, US-153, AC-466, AC-467, AC-468, AC-469, AC-470, AC-471
- Arquivos: app/game/shop-catalog.ts, app/types/weapon.ts, app/game/dash.ts, app/game/spin.ts, app/game/cave.ts, app/lib/shop-stats.ts, app/game/body.ts, app/lib/self-prediction.ts, __tests__/game/be46-balanco-espada-machado.test.ts
- Notas: `dashPlayerDamage` novo na arma; `SPIN_SPEED = 1.5` em spin.ts usado no passo do boneco.

## T-189 — Animação do giro com raio de 2 blocos [concluida]
- Refs: US-153, AC-472
- Arquivos: app/lib/axe-whirl.ts, app/lib/actor-pose.ts, __tests__/lib/be46-giro-animacao.test.ts
- Notas: só aparência; raio e velocidade de volta exportados para o teste.

## T-192 — Arco: 35 de dano e corda mais rápida [concluida]
- Refs: US-156, AC-480
- Arquivos: app/game/shop-catalog.ts, app/game/draw.ts, __tests__/game/be46-arco.test.ts
- Notas: a tela (app/lib/actor-pose.ts) lê os mesmos tempos de BOW_DRAW.
