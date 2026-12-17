# Tasks: Sons da cura, da munição e do passo

> feature: be43-sons-cura-municao

## T-172 — Catálogo: passo mais baixo (−46 dB), bolhas na cura e o "plin" da munição [pendente]
- Refs: US-141, US-142, AC-425, AC-428, AC-429
- Arquivos: app/types/sound.ts, app/lib/sound-catalog.ts, public/sounds/cura-bolhas-c1.wav, public/sounds/cura-bolha-fim-c1.wav, public/sounds/cura-plin-v5.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-refrigerante-v1.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-bolhas-c1.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-bolha-fim-c1.wav, .claude/skills/gerar-audio/prontos/carregamento/cura-plin-v5.wav, .claude/skills/gerar-audio/biblioteca/aprovados.json, __tests__/lib/be43-catalogo-sons.test.ts
- Notas: cópias mono das variações aprovadas em public/sounds. O efeito cura-plin no efeitos.json e o conserto da galeria (pular WAV sem metadados) ficaram na pasta principal, junto com as mudanças da skill gerar-audio de outra sessão.

## T-173 — Tentar atirar sem munição toca o "plin" para quem tentou [pendente]
- Refs: US-142, AC-427
- Arquivos: app/game/cave.ts, __tests__/game/be43-sem-municao.test.ts
- Notas: depende da T-172 (a chave `sem-municao` precisa existir). Primeiro o som tocava no tiro que zerava a arma; o usuário testou e pediu no gatilho seco. O gatilho seco conta o intervalo da arma (sem isso, o botão segurado tocaria a cada pedido).

## T-174 — Bolhas tocam ao começar a aplicar a poção e uma bolha ao curar [pendente]
- Refs: US-141, AC-426
- Arquivos: app/game/potion.ts, __tests__/game/be43-bolhas-cura.test.ts, __tests__/game/be40-pocoes.test.ts
- Notas: o usuário trocou a lata de refrigerante pelas bolhas do arquivo dele. O AC-416 (be40) passou a checar o som de fim da cura.
