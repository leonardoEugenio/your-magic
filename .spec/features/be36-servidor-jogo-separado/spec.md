# Spec: Servidor do jogo separado da Vercel

> feature: be36-servidor-jogo-separado
> status: rascunho

## Contexto

O projeto está hospedado na Vercel, mas o jogo não roda lá: o `server.ts` (Next + WebSocket em `/ws`, salas na
memória, relógio de 50 ms) é ignorado pela Vercel, que só serve as páginas com funções serverless. O WebSocket em beta
das Functions da Vercel (jun/2026) espalha os jogadores da mesma sala por instâncias diferentes e derruba a conexão no
tempo máximo da função (300 s no Hobby), então não serve para a partida.

Decisão do usuário (2026-11-30): **dividir** — as páginas ficam na Vercel e o servidor do jogo vira um processo
próprio, no **Fly.io** (escolha do usuário em 2026-11-30). O `npm run dev` continua igual: um processo só, Next + jogo.

Achado no caminho: o `next build` da Vercel também quebrava antes de publicar, na checagem de tipos, porque o
`tsconfig.json` inclui os testes e vários têm tipos desatualizados (US-117, AC-352).

## Histórias

### US-115 — Jogar pela página da Vercel

Como jogador, quero abrir o jogo pelo endereço da Vercel e entrar numa sala, para jogar sem precisar de alguém
hospedando na própria máquina.

#### AC-347 — A página conecta no servidor do jogo configurado, ou no próprio endereço quando não há configuração

- **Dado** a página do jogo aberta
- **Quando** ela conecta no servidor do jogo
- **Então** com `NEXT_PUBLIC_GAME_SOCKET_URL` preenchida (ex.: `wss://jogo.exemplo.com/ws`) ela usa esse endereço;
  sem a variável, usa o próprio endereço da página em `/ws` (`ws://` em http e `wss://` em https), como hoje

### US-116 — Servidor do jogo rodando sozinho

Como quem hospeda o jogo, quero subir só o servidor do jogo, sem o Next, para colocá-lo num host que mantenha o
processo ligado.

#### AC-348 — O host consegue checar se o servidor do jogo está de pé

- **Dado** o servidor do jogo rodando sozinho
- **Quando** o host pede `GET /health`
- **Então** recebe 200 com `ok`; qualquer outro endereço HTTP recebe 404

#### AC-349 — Um jogador conecta no servidor sozinho e cria uma sala

- **Dado** o servidor do jogo rodando sozinho (sem o Next)
- **Quando** um jogador conecta em `/ws` e cria uma sala com um username válido
- **Então** ele recebe o lobby da sala (`lobby`), igual ao `npm run dev`; conexão em outro caminho é recusada (404)

#### AC-350 — Só páginas liberadas conectam no servidor do jogo

- **Dado** o servidor do jogo com `GAME_ALLOWED_ORIGINS` preenchida (lista separada por vírgula, aceita `*` no
  subdomínio, ex.: `https://your-magic.vercel.app,https://*.vercel.app`)
- **Quando** uma página de outra origem tenta conectar em `/ws`
- **Então** a conexão é recusada (403) e a de uma origem da lista entra; com a lista vazia, qualquer origem entra

### US-117 — Saber como publicar as duas partes

Como dono do projeto, quero um jeito pronto de empacotar o servidor do jogo, um build da Vercel que passe e um guia do
que configurar em cada lado (`docs/deploy.md`), para publicar sem adivinhar variáveis.

#### AC-351 — O pacote do servidor do jogo sobe só o servidor do jogo, pronto para o Fly

- **Dado** o `Dockerfile` e o `fly.toml` do projeto
- **Quando** o Fly constrói e roda a imagem
- **Então** ela empacota `game-server.ts` (`npm run build:game`) e roda `npm run start:game` na porta 8080; o Fly checa
  `/health` e mantém uma máquina sempre ligada (sem desligamento automático)

#### AC-352 — O build da Vercel não cai por causa dos testes

- **Dado** um teste com tipo desatualizado no projeto
- **Quando** a Vercel roda `next build`
- **Então** a checagem de tipos olha só o código da aplicação (`tsconfig.build.json`, sem `__tests__`, `test-utils` e
  `app/tests`) e o build passa; o editor e o Jest continuam vendo os testes pelo `tsconfig.json`

## Fora de escopo

- Usar o WebSocket (beta) das Functions da Vercel.
- Criar o app no Fly e configurar a Vercel (feito pelo usuário, seguindo `docs/deploy.md`).
- Corrigir os tipos desatualizados dos testes antigos (dívida separada; ficam fora do build).
- Guardar salas fora da memória (Redis) ou rodar mais de uma instância do servidor do jogo.
- Mudar o protocolo de mensagens, a simulação ou a forja.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-236 | O servidor do jogo roda no Fly.io, com Dockerfile (serve também para outro host) | confirmada | usuário: "vou usar o fly.io" (2026-11-30) |
| ASM-237 | As chaves da IA (`GEMINI_API_KEY`, `GEMINI_MODEL`, `WEAPON_AI`) e `MAP_SEED` vão no host do jogo, não na Vercel: a forja e o mapa rodam no servidor do jogo | confirmada | `weapon-generator.ts` e `cave-session.ts` só rodam no processo do WebSocket |
| ASM-238 | `GAME_ALLOWED_ORIGINS` vazia libera qualquer origem (e o servidor avisa no log), para não travar quem testa | confirmada | escolha do usuário em 2026-11-30 |
| ASM-239 | Só uma instância do servidor do jogo: todas as salas ficam no mesmo processo | confirmada | decorre de manter as salas na memória; no Fly: `fly scale count 1` e `--ha=false` |
| ASM-240 | Executar as tarefas uma após a outra, na árvore principal | confirmada | a resposta marcou "nenhuma" e as três; seguido o recomendado (2026-11-30) |
| ASM-241 | O build da Vercel pode deixar os testes fora da checagem de tipos, porque eles não vão para produção | confirmada | doc do Next 16 (`typescript.tsconfigPath`); build local passou com a mudança |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-063 | Onde roda o servidor do jogo? | respondida | Fly.io (ASM-236) |
