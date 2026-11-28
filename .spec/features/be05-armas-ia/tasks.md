# Tasks: Armas criadas por IA

> feature: be05-armas-ia

<!--
  Status: pendente | em-andamento | concluida
    (atalho: `onp-spec tarefa <feature> <T-xxx> <status>`)
  T-016 (contrato: tipos, tabela de campos e mensagens) é feita e commitada
  ANTES das faixas — as demais tarefas só consomem o contrato (ver design.md).
  Escolha do usuário (2026-11-28): paralelizar T-017, T-018, T-019 e T-021;
  T-020 e T-022 depois, uma após a outra. Executar só depois que
  be04-animacoes-boneco for commitada (ela edita player-sprite, cave-view e
  globals.css). Com T-016 concluída, regenerar:
  `onp-spec plano be05-armas-ia --paralelizar T-017,T-018,T-019,T-021`.
-->

## T-016 — Contrato: campos da arma, tipos e mensagens [concluida]
- Refs: US-017, AC-054, AC-057
- Arquivos: app/lib/weapon-fields.ts, app/lib/weapon-schema.ts, app/types/weapon.ts, app/types/cave.ts, app/lib/room-messages.ts, app/game/cave.ts, app/game/vision.ts, __tests__/game/vision.test.ts
- Esforço: alto
- Notas: `WEAPON_FIELDS` com a tabela do design.md (tipo, limites, valor do
  soco, sentido, peso) — fonte única dos limites, do esquema JSON da IA e do
  piso. `weaponResponseJsonSchema()` (campos + `price`), `STARTING_PUNCH`
  completo (preço 0). Tipos `WeaponSpec`, `Weapon`, `WeaponSlot`, `SlotView`.
  Mensagens `forgeWeapon`, `forgeResult` e códigos de erro. Feito: adaptação
  mínima de cave.ts/vision.ts ao novo formato dos espaços (`WeaponSlot`), para
  a árvore seguir verde; `PlayerView.slots` continua com os nomes e ganhou
  `slotDetails` ao lado, para a tela atual não quebrar antes de T-021.

## T-017 — Regras da arma: ajustar aos limites e piso de preço [concluida]
- Refs: US-017, AC-054, AC-055, AC-056
- Arquivos: app/game/weapon.ts, __tests__/game/weapon.test.ts
- Esforço: medio
- Notas: `normalizeWeapon(raw: unknown): Weapon` (prende cada número ao
  limite, campo ausente/inválido = valor do soco, nome vazio = "Arma sem nome",
  preço = max(ceil(raw.price), piso)). `priceFloor(spec)` = 1 + ceil(Σ peso ×
  vantagem). Só lê `WEAPON_FIELDS`.

## T-018 — Regras da caverna: arma na barra, construção, alcance e intervalo [concluida]
- Refs: US-015, US-016, US-018, AC-043, AC-049, AC-050, AC-051, AC-052, AC-053, AC-059, AC-060
- Arquivos: app/game/cave.ts, app/game/forge.ts, app/game/vision.ts, __tests__/game/cave-forge.test.ts
- Esforço: alto
- Notas: `freeSlot(cave, id)`, `addForgedWeapon(cave, id, weapon)` (paga ou
  deixa em construção, seleciona e `forges++` quando pronta). `attack` usa
  `max_range` (primeira célula não-caminho) e `cooldown`; espaço em construção
  não bate; ponto ganho enche a arma em construção mais à esquerda. View com
  `SlotView`, `weaponType` e `forges`. Ajustar testes de be03 ao novo formato
  dos espaços.

## T-019 — Gerador de armas: Gemini e gerador falso [concluida]
- Refs: US-015, US-017, AC-046, AC-057, AC-058
- Arquivos: app/services/weapon-generator.ts, __tests__/services/weapon-generator.test.ts, .env.example
- Esforço: medio
- Notas: `createGeminiGenerator({ apiKey, model, fetch })` → `(prompt) =>
  Promise<unknown>`; lança erro sem chave, em HTTP ≠ 200, tempo > 20 s ou
  JSON inválido. `createFakeGenerator()` conforme design.md.
  `defaultWeaponGenerator()` usa `WEAPON_AI=fake` ou o Gemini. Documentar
  GEMINI_API_KEY e GEMINI_MODEL no `.env.example` (sem valores).

## T-020 — Servidor: pedido de arma pelo WebSocket [concluida]
- Refs: US-015, US-016, AC-043, AC-046, AC-047, AC-058
- Arquivos: app/services/cave-session.ts, app/services/room-socket.ts, __tests__/services/forge-socket.test.ts
- Esforço: medio
- Notas: Depende de T-017, T-018 e T-019. `forgeWeapon(id, prompt)`
  assíncrono na sessão (gerador injetável em `CaveSessionOptions`), um pedido
  por vez por jogador; sem espaço livre não chama o gerador. Socket responde
  `forgeResult` ou `error` e reenvia as views.

## T-021 — Tela: forja, barra com progresso e detalhes, mão e brilho roxo [concluida]
- Refs: US-015, US-016, US-018, US-019, AC-043, AC-044, AC-045, AC-046, AC-047, AC-048, AC-049, AC-051, AC-061, AC-062, AC-063
- Arquivos: app/components/cave/weapon-forge.tsx, app/components/cave/weapon-glyph.tsx, app/components/cave/weapon-bar.tsx, app/components/cave/player-sprite.tsx, app/components/cave/cave-hud.tsx, app/hooks/use-room.ts, app/globals.css, app/page.tsx, __tests__/components/weapon-bar.test.tsx, __tests__/components/player-sprite.test.tsx, __tests__/components/weapon-forge.test.tsx
- Esforço: alto
- Notas: Forja com campo (3–300 caracteres) e botão "Criar arma"/"Criando…",
  mensagens de erro do servidor. Teclas do jogo ignoradas com foco em campo de
  texto. Barra: nome, barra de progresso `n/preço` (`role="progressbar"`),
  detalhes (descrição, tipo, preço) no hover/foco. Mão com desenho por
  `weaponType`; brilho roxo ~600 ms quando `forges` aumenta. "Pontos de
  matéria". Layout responsivo. Feito: use-move-keys.ts já ignorava teclas em
  campo de texto (be03), então não foi alterado.

## T-022 — E2E da forja e textos de pontos de matéria [concluida]
- Refs: US-015, US-016, US-019, AC-043, AC-044, AC-045, AC-046, AC-048, AC-049, AC-050, AC-051, AC-063
- Arquivos: app/tests/forja.spec.ts, app/tests/caverna.spec.ts, app/tests/controles.spec.ts, playwright.config.ts, .spec/features/be02-mapa-caverna/spec.md, .spec/features/be03-controles-armas-boneco/spec.md
- Esforço: medio
- Notas: Depende de T-020 e T-021. `WEAPON_AI=fake` no webServer do
  Playwright. Trocar "Pontos de construção" por "Pontos de matéria" nos testes
  e no texto das specs be02/be03.

## T-025 — Toast com o erro da API da IA [concluida]
- Refs: US-015, AC-046, AC-069
- Arquivos: app/services/weapon-generator.ts, app/services/cave-session.ts, app/services/room-socket.ts, app/lib/room-messages.ts, app/hooks/use-room.ts, app/components/toast.tsx, app/page.tsx, __tests__/services/weapon-generator.test.ts, __tests__/services/forge-socket.test.ts, __tests__/components/toast.test.tsx, app/tests/forja.spec.ts
- Esforço: medio
- Notas: O gerador lança erro com o status e o `error.message` do Gemini
  (ou a causa local). A sessão devolve esse texto em `detail` junto do
  FORJA_FALHOU; o socket manda `{ type: "error", code, message, detail }`.
  O cliente mostra `detail` num toast (role="alert", "Fechar", ~6 s). A IA
  falsa simula o erro com o prompt "falhar".


## T-026 — Modelo padrão do Gemini: gemini-3.8-flash [concluida]
- Refs: US-017, AC-057
- Arquivos: app/services/weapon-generator.ts, __tests__/services/weapon-generator.test.ts, .env.example
- Esforço: baixo
- Notas: Em 2026-11-28 o Gemini recusou `gemini-2.5-flash` com 404 NOT_FOUND
  ("no longer available to new users") e indicou `gemini-3.8-flash`. O erro
  chegou ao jogador pelo toast (AC-069). GEMINI_MODEL continua sobrescrevendo.
