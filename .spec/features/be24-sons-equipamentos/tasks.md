# Tasks: Sons dos equipamentos — biblioteca para aprovação

> feature: be24-sons-equipamentos

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
-->

## T-105 — Catálogo e metadados: flecha, clique da mineradora, duração e hash [em-andamento]
- Refs: US-083, AC-267, AC-268, AC-269, AC-273
- Arquivos: .claude/skills/gerar-audio/efeitos.json, .claude/skills/gerar-audio/kit/organizar.mjs, .claude/skills/gerar-audio/kit/galeria.mjs, .claude/skills/gerar-audio/SKILL.md
- Notas: `flecha` em `disparos-projeteis` e categoria nova `maquinas` com `clique-mineradora`. O organizar passa a gravar
  `duracao_s`, `sample_rate`, `canais` e `sha256` lidos do WAV, para o teste conferir sem precisar do áudio no git.
  Os 6 efeitos ganham `audicao` (perfil de audição) e prompt seco (`close mic, dry, no reverb`).

## T-106 — Gerar as 5 variações dos 6 sons e organizar [em-andamento]
- Refs: US-083, AC-267, AC-268, AC-269
- Arquivos: .claude/skills/gerar-audio/biblioteca
- Notas: depende de T-105. Pelo Mirli local (API HTTP ou MCP `soundbox.generate`), seed = 1000 × posição do efeito na
  categoria + N. Copia com `kit/organizar.mjs` (os originais ficam em `~/.mirli/sounds`) e monta a galeria.

## T-107 — Testes da biblioteca e da não-integração [pendente]

- Refs: US-083, AC-267, AC-268, AC-269, AC-270, AC-273
- Arquivos: __tests__/features/be24-sons-equipamentos.test.ts
- Notas: lê `efeitos.json` e os `.json` de `originais/`; confere o hash quando o WAV existe; varre `app/` e `public/`.

## T-108 — Perfil de audição: volume que cai com a distância [concluida]
- Refs: US-084, AC-271, AC-272
- Arquivos: app/types/sound.ts, app/lib/sound-schema.ts, app/game/sound.ts, __tests__/game/be24-audicao.test.ts
- Notas: função pura `hearingVolume(distance, profile)` e `hearingVolumeAt(listener, source, profile)`; tipo
  `SoundProfile` em `app/types`; esquema Zod em `app/lib` (o mesmo que validará perfil vindo da IA). Nada toca som.

## T-109 — Estéreo: o som vem do lado da fonte [pendente]

- Refs: US-084, AC-274, AC-272
- Arquivos: app/types/sound.ts, app/lib/sound-schema.ts, app/game/sound.ts, __tests__/game/be24-audicao.test.ts, .claude/skills/gerar-audio/efeitos.json
- Notas: campo opcional `pan` no `SoundProfile` (padrão 0,8) e `hearingPan(listener, source, profile)`; `hearingAt` devolve volume e pan juntos.
