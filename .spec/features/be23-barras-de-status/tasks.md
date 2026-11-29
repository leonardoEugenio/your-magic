# Tasks: Barras de status

> feature: be23-barras-de-status

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  Ordem: T-104 usa a folha de T-103 e a espera que T-102 põe na view.
-->

## T-102 — Servidor: espera da arma na mão na view [concluida]
- Refs: US-082, AC-265
- Arquivos: app/game/weapon-wait.ts, app/game/vision.ts, app/types/cave.ts, __tests__/game/be23-espera.test.ts
- Esforço: medio

## T-103 — Arte: moldura, preenchimentos e ícones das barras [concluida]
- Refs: US-081, AC-261
- Arquivos: .claude/skills/pixel-art/arte/hud/status.mjs, public/sprites/hud/status.png, public/sprites/hud/status.json
- Esforço: medio

## T-104 — Tela: barras de vida e munição com a espera na borda [concluida]
- Refs: US-081, US-082, AC-261, AC-262, AC-263, AC-264, AC-266
- Arquivos: app/components/cave/status-bars.tsx, app/components/cave/wait-border.tsx, app/hooks/use-wait-progress.ts, app/services/cave-session.ts, app/components/cave/cave-hud.tsx, app/components/cave/ammo-status.tsx, app/page.tsx, app/globals.css, __tests__/components/be23-barras.test.tsx, __tests__/components/be23-espera-na-borda.test.tsx
- Esforço: medio
