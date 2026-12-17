# Design: Be61 — contratos entre as faixas

Vale para todas as tarefas. Priorize legibilidade; nada de abstração nova além do que está aqui.

## Como testar (obrigatório)
- NÃO rode `scripts/verify-tests.mjs` nem Playwright: as faixas rodam em paralelo e a suíte E2E disputa a mesma porta. Isto substitui a regra do prompt.
- Rode só os testes que você tocou ou quebrou: `node node_modules/.bin/jest <arquivos>`; tipos: `node node_modules/typescript/bin/tsc --noEmit`; lint: `node node_modules/eslint/bin/eslint.js <arquivos>`.
- O Jest já tem falhas antigas na base; conserte só o que a sua mudança quebrou. Teste antigo que comprava/colocava o armazém passa a usar o armazém consertado (sem enfraquecer a asserção).

## Parâmetros — `app/game/base-buildings.ts` (um só lugar)
- `BASE_BUILDINGS.armazem`: nome "o Armazém", custo 60 materiais e 0 industrial, posição na casa: canto de cima do LADO DA PORTA (a loja usa o outro): `x = flag.x + toCenter * 2`, `y = flag.y - 2`.
- `BASE_BUILDINGS.estacao_cura`: nome "a Estação de Cura", custo 50 materiais e 20 industriais, posição: canto de baixo do lado da porta (era o meio da parede de baixo; mudou no ajuste do balcão): `x = flag.x ± 2`, `y = flag.y + 2`.
- `REPAIR_REACH = 2`.
- `HEALING_STATION = { amount: 5, everyMs: 1000, delayAfterDamageMs: 3000 }`.
A tela importa daqui; nenhum número repetido em outro arquivo.

## Motor (T-214, T-215)
- Armazém quebrado: estrutura nova `armazem_quebrado` em `cave.structures` (passable "none", blocksSight false, indestructible). `buildHouses` a coloca. Consertado: vira `armazem` (500 de vida) e `cave.warehouses[team] = newWarehouse(at)`. Destruído (`removeStructure`): volta `armazem_quebrado`, zera o que foi entregue. `dismantle` no armazém devolve "indestructible".
- O entregue por time fica em um campo do `Cave` (materiais e industrial por time e construção); persiste entre rodadas, zera em partida nova.
- Some por completo: armazém na loja (`shop-catalog`, `shop.ts`, permissão `warehousePermit`), em `BUILDABLE_TYPES`, os resultados "has-warehouse"/"no-permit"/"door-blocked" e os códigos de erro ligados a eles. `SEM_ARMAZEM`: "Sem armazém não dá para construir: conserte o da sua casa".
- Estação de cura NÃO é estrutura (não bloqueia, não apanha): é chão. Estado em um campo do `Cave` (célula e se está pronta, por time), criada em `buildHouses`.
- Conserto pelo F: o cliente já manda `detonate`; no servidor `session.interact` ganha o conserto depois de bandeira/bateria/saque. Só vivo, andar 0, dentro do cômodo da própria casa, a até `REPAIR_REACH`; entrega o mínimo entre o que tem e o que falta (materiais e industrial do JOGADOR). Sem nada útil para entregar: aviso em `cave.notices` com code `NO_REPAIR_MATERIAL` para o jogador, e `interact` devolve true (para o F não detonar o C4).
- Dano recente: `damagePlayer` marca `target.hurt = true` (sem relógio); o passo da cura (`app/game/healing-station.ts`, chamado em `step-cave.ts`) troca a marca por `noHealUntil = now + delayAfterDamageMs`.
- Cada pulso de cura: `health` até `maxHealthOf`, `heals += 1`, `emitSound(cave, "cura-bolhas", player.exact)`; o passo devolve true.

## Contrato da view (o motor entrega, a tela consome)
- `PlayerView.repairHint?: { building: "armazem" | "estacao_cura"; missing: { materiais: number; industrial: number }; at: { x: number; y: number } }` (`at` em célula do MAPA). Só existe quando o jogador pode consertar.
- `PlayerView.stations?: { x: number; y: number; team: Team; built: boolean }[]` — coordenadas da view, como as estruturas; só as células já vistas.
- `shopNear` só é true se a loja for mais perto que o alvo de conserto; `repairHint` só se o contrário (empate: loja).

## Arte (T-213) — nomes dos quadros
- Folhas `construcoes/base-<time>`: quadro novo `armazem-quebrado` (16x16, mesmo caixote e barril do `armazem`, quebrados), e tire nada dos existentes.
- Folha nova `efeitos/estacao-cura` (arquivo `arte/efeitos/estacao-cura.mjs`), quadros 24x24 com âncora 0.5/0.5: `estacao-quebrada` (base de pedra rachada, cruz apagada, escombros) e `estacao-cura-0..3` (círculo verde no chão com a cruz médica, animação `estacao-cura`).
- Rode `node .claude/skills/pixel-art/kit/gerar.mjs base-do-time` e `... gerar.mjs estacao-cura`, olhe as prévias com Read e copie a arte para `prontos/`.

## Tela (T-216)
- Balão (HelpBalloon) em cima de `repairHint.at`: "F: Para consertar (50 materiais e 20 industriais) o Armazém" — só o que falta. `fKeyAction` devolve "server" com `repairHint`. Ordem: depois de curar aliado/torreta/bandeira/bateria/saque.
- Registre a folha em `app/lib/sprites.ts`; desenhe a estação embaixo dos bonecos e da sombra (como o círculo da mineradora em `miner-scene.ts`); `armazem_quebrado` entra em `tile-sprites.ts` e tem desenho de reserva em `structure-art.ts`.
- "+N" verde em cima do boneco (inclusive o próprio) quando `heals` muda e a vida sobe, no molde de `damage-numbers.tsx`.
- Aviso `NO_REPAIR_MATERIAL`: "Você não tem o material que falta para o conserto".
- Atualize textos do armazém (roda/card de construção, barra de colocar, manual, tutorial): conserta-se, não se compra.
