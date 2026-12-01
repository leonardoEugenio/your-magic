# Tasks: Sons da cura, da munição e do passo

> feature: be43-sons-cura-municao

## T-172 — Catálogo: passo mais baixo, refrigerante na cura e o "plin" da munição [pendente]
- Refs: US-141, US-142, AC-425, AC-426, AC-428
- Arquivos: app/types/sound.ts, app/lib/sound-catalog.ts, public/sounds/cura-refrigerante-v1.wav, public/sounds/cura-plin-v5.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-refrigerante-v1.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-plin-v5.wav, .claude/skills/gerar-audio/biblioteca/aprovados.json, __tests__/lib/be43-catalogo-sons.test.ts
- Notas: cópias mono das variações aprovadas em public/sounds. O efeito cura-plin no efeitos.json e o conserto da galeria (pular WAV sem metadados) ficaram na pasta principal, junto com as mudanças da skill gerar-audio de outra sessão.

## T-173 — A munição que zera toca o "plin" para quem atirou [pendente]
- Refs: US-142, AC-427
- Arquivos: app/game/projectile.ts, app/game/charge.ts, __tests__/game/be43-sem-municao.test.ts
- Notas: depende da T-172 (a chave `sem-municao` precisa existir).
