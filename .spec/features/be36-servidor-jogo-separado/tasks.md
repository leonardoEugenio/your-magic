# Tasks: Servidor do jogo separado da Vercel

> feature: be36-servidor-jogo-separado

## T-141 — Página escolhe o endereço do servidor do jogo [concluida]

- Refs: US-115, AC-347
- Arquivos: app/lib/reconnecting-socket.ts, __tests__/lib/socket-url.test.ts
- Notas: `socketUrl()` lê `NEXT_PUBLIC_GAME_SOCKET_URL` (embutida no build da Vercel); sem ela, mesmo host em `/ws`.

## T-142 — Entrada do jogo compartilhada e servidor sozinho [concluida]

- Refs: US-116, AC-348, AC-349, AC-350
- Arquivos: app/services/game-socket.ts, server.ts, game-server.ts, __tests__/services/game-socket.test.ts, onpspec.config.json
- Notas: `game-socket.ts` cria o WebSocketServer (deflate + salas), filtra caminho `/ws` e origem, e responde `/health`.
  `server.ts` (dev, com Next) e `game-server.ts` (só jogo) usam a mesma entrada — sem duplicar regra.

## T-143 — Empacotar para o Fly, destravar o build da Vercel e documentar [em-andamento]

- Refs: US-117, AC-351, AC-352
- Arquivos: Dockerfile, .dockerignore, fly.toml, package.json, package-lock.json, .gitignore, .env.example, next.config.ts, tsconfig.build.json, docs/deploy.md, __tests__/services/game-server-package.test.ts
- Notas: `build:game` empacota com esbuild (imagem de 240 MB, antes 1,4 GB com node_modules); `start:game` roda o pacote.
  `tsconfig.build.json` tira os testes da checagem do `next build`. Depende de T-142 (game-server.ts).
