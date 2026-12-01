# Tasks: Be28 brilho poste na sombra

> feature: be28-brilho-poste-na-sombra

## T-114 — Brilho do poste só à vista e embaixo da sombra [concluida]
- Refs: US-088, AC-283, AC-284, AC-285, AC-286
- Arquivos: app/lib/lamp-scene.ts, app/lib/cave-scene.ts, __tests__/lib/be28-brilho-poste-na-sombra.test.ts
- Notas: `lamps.sync` recebe a visibilidade e acende/apaga cada brilho conforme o poste está visível agora (`glowingLamps`, função pura); a camada dos brilhos sai do `overlay` e vai para a camada das bandeiras/mineradora, abaixo da sombra.
