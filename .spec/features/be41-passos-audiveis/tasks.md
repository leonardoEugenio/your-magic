# Tasks: Passos que se ouvem no escuro

> feature: be41-passos-audiveis

## T-167 — Som de passo no catálogo (arquivo aprovado, mono, equilibrado) [concluida]
- Refs: US-138, AC-419
- Arquivos: app/types/sound.ts, app/lib/sound-catalog.ts, public/sounds/passos-terra-v5.wav, .claude/skills/gerar-audio/prontos/dash-movimento/passos-terra-v5.wav, .claude/skills/gerar-audio/efeitos.json, .claude/skills/gerar-audio/biblioteca/aprovados.json, __tests__/lib/be41-catalogo-passo.test.ts
- Notas: cópia mono da variação aprovada em public/sounds. Troca: o usuário recusou a pedra e os primeiros passos na terra (soavam como vários passos); a v5 aprovada foi cortada no fim do primeiro impacto. Prompt de 0,4 s saturava (71% no limite); com 1 s saiu limpo e o Mirli cortou o silêncio.

## T-168 — Andar registra um passo a cada célula, ouvido até 5 células [concluida]
- Refs: US-138, AC-417, AC-418
- Arquivos: app/game/step-sounds.ts, app/game/cave.ts, __tests__/game/be41-passos.test.ts, __tests__/game/be34-sons-mundo.test.ts
- Notas: depende da T-167 (a chave `passo` precisa existir no tipo e no catálogo). Os testes da porta e do bip (be34) agora tiram o passo da lista, porque andar passou a fazer passo.
