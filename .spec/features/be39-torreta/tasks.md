# Tasks: Torreta automática

> feature: be39-torreta

## T-160 — Sons da torreta: tiro único de metralhadora e recarga [pendente]

- Refs: US-133, AC-404
- Arquivos: public/sounds, app/lib/sound-catalog.ts, app/types/sound.ts, .claude/skills/gerar-audio/efeitos.json, .claude/skills/gerar-audio/biblioteca, .claude/skills/gerar-audio/prontos, __tests__/lib/be39-sons-torreta.test.ts
- Notas: skill `gerar-audio` (Mirli): `tiro-metralhadora` (um disparo seco e curto, mais agudo que a pistola) e `recarga-torreta` (fita de munição entrando + trava). Escolher a melhor variação de cada (5 por efeito), medir o `rmsDb` e balancear como a be29 (tiro −24 dB, recarga −27 dB). Alcance: tiro 14, recarga 6. Vem antes da T-161, que emite estes sons.
- Esforço: medio

## T-161 — Regras da torreta no motor, na loja e na tecla F [pendente]

- Refs: US-130, US-131, US-132, AC-390, AC-391, AC-392, AC-393, AC-394, AC-395, AC-396, AC-397, AC-398, AC-399, AC-401
- Arquivos: app/game/turret.ts, app/game/turret-catalog.ts, app/types/turret.ts, app/types/structure.ts, app/types/cave.ts, app/types/shop.ts, app/types/weapon.ts, app/types/notice.ts, app/game/shop-catalog.ts, app/game/shop.ts, app/game/cave.ts, app/game/structures.ts, app/game/projectile.ts, app/game/health.ts, app/game/vision.ts, app/lib/notice-info.ts, app/lib/room-messages.ts, app/lib/death-info.ts, app/services/cave-session.ts, app/services/game-messages.ts, __tests__/game/be39-torreta.test.ts
- Notas: os nove parâmetros ficam em `turret-catalog.ts` (`TurretStats`); as contas puras (alvo, giro, aquisição, rajada, sorteio do tiro, recarga) em `turret.ts`, com o sorteio injetável para os testes. A torreta é uma construção `torreta` (1 célula, vida 200, não passa ninguém) com estado próprio (ângulo, munição, alvo, horários) e `stepTurrets` no tick da sessão. A bala é um projétil com o time da torreta (dono pode ter saído) e arma "Torreta" (velocidade e largura da pistola). F (mensagem `detonate`): perto da própria torreta recarrega; senão detona o C4. A view leva as torretas à vista (ângulo; munição e o convite de recarga só para o próprio time). Depende da T-160 (chaves de som).
- Esforço: alto

## T-162 — Arte da torreta: base por time, cano e ícone [pendente]

- Refs: US-133, AC-402, AC-403
- Arquivos: .claude/skills/pixel-art/arte/construcoes/torreta.mjs, .claude/skills/pixel-art/arte/itens/itens.mjs, public/sprites/construcoes, public/sprites/itens, .claude/skills/pixel-art/prontos, .claude/skills/pixel-art/previa, __tests__/lib/be39-torreta-arte.test.ts
- Notas: skill `pixel-art`. Base metálica 16×16 com faixa na cor do time (`construcoes/torreta-vermelho|azul`) e o cano separado, apontando para a direita, girado pela tela (`construcoes/torreta-cano`). Ícone `torreta` na folha de itens. A bala reaproveita a `bala` de `efeitos/projeteis` (nada novo).
- Esforço: medio

## T-163 — Torreta na tela: base, cano girando, bala e convite de recarga [pendente]

- Refs: US-132, US-133, AC-399, AC-400, AC-402, AC-403
- Arquivos: app/lib/turret-scene.ts, app/lib/cave-scene.ts, app/lib/sprites.ts, app/lib/structure-art.ts, app/lib/weapon-art.ts, app/components/cave/projectile-sprite.tsx, app/components/cave/cave-view.tsx, app/components/cave/build-overlay.tsx, app/hooks/use-build-mode.ts, app/components/cave/turret-reload-hint.tsx, app/types/weapon.ts, app/game/vision.ts, __tests__/lib/be39-torreta-tela.test.tsx
- Notas: depende da T-161 (view) e da T-162 (folhas). Camada própria na cena (como a mineradora): base do time + cano girado no ângulo da view, suavizado entre ticks. "Torreta" usa a `bala` no desenho do projétil. O convite vem da view (`turretReload: { amount, matter, industrial, affordable }`).
- Esforço: medio
