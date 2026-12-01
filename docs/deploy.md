# Publicar o Your Magic: páginas na Vercel, jogo no Fly.io

O jogo tem duas partes:

| Parte | O que é | Onde roda |
|---|---|---|
| **Páginas** | o Next (tela inicial, lobby, desenho da caverna) | **Vercel** |
| **Servidor do jogo** | `game-server.ts`: WebSocket em `/ws`, salas na memória, relógio de 50 ms, forja com IA | **Fly.io** |

A Vercel não roda o servidor do jogo: as funções dela não guardam as salas na memória e derrubam a conexão no tempo
máximo da função. Por isso o jogo roda separado, num processo que fica ligado.

No dia a dia nada muda: `npm run dev` continua subindo as duas partes juntas em `http://localhost:3000`.

## 1. Servidor do jogo no Fly.io

Pré-requisito: [flyctl](https://fly.io/docs/flyctl/install/) instalado e `fly auth login` feito.

```bash
# Uma vez só: cria o app usando o fly.toml do repositório (não publica ainda).
fly launch --no-deploy --copy-config --name <nome-do-app>
#   → se o nome mudar, atualize `app = "..."` no fly.toml

# Variáveis do servidor do jogo (ficam guardadas no Fly, NÃO vão em .env).
fly secrets set \
  GAME_ALLOWED_ORIGINS="https://<seu-projeto>.vercel.app,https://*.vercel.app" \
  GEMINI_API_KEY="<sua chave>"
# Opcionais: GEMINI_MODEL, MAP_SEED (mapa fixo), WEAPON_AI=fake (IA falsa, para teste)

# Publica (o Fly constrói o Dockerfile, não precisa de build local).
fly deploy --ha=false

# Garante UMA máquina só: as salas vivem na memória de um processo.
fly scale count 1
```

Conferir:

```bash
curl https://<nome-do-app>.fly.dev/health   # → ok
fly logs                                    # → "Servidor do jogo na porta 8080..." e "[jogo] conectou ..."
```

> **Uma máquina só.** O `fly deploy` normal cria 2 máquinas (alta disponibilidade). Com duas, jogadores da mesma
> sala podem cair em máquinas diferentes e não se enxergar — por isso `--ha=false` e `fly scale count 1`.
> O `fly.toml` também desliga o desligamento automático (`auto_stop_machines = "off"`): parada, a máquina perderia as
> partidas.

> **Deploy derruba as partidas.** Ao publicar uma versão nova, a máquina reinicia e as salas em andamento somem;
> os jogadores reconectam sozinhos, mas voltam para a tela inicial.

## 2. Páginas na Vercel

Em **Settings → Environment Variables** do projeto na Vercel:

| Variável | Valor | Para quê |
|---|---|---|
| `NEXT_PUBLIC_GAME_SOCKET_URL` | `wss://<nome-do-app>.fly.dev/ws` | a página conecta no servidor do jogo |
| `NEXT_PUBLIC_WEAPON_FORGE` | `on` (opcional) | mostra a forja de armas com IA |

Depois **refaça o deploy** (Deployments → Redeploy): variáveis `NEXT_PUBLIC_*` são embutidas na página na hora do
build; mudar a variável sem refazer o build não tem efeito.

Configurações do projeto (padrão da Vercel, não precisa mexer): Framework **Next.js**, Build Command `next build`.
As chaves da IA (`GEMINI_API_KEY`...) **não** vão na Vercel — a forja roda no servidor do jogo.

## Variáveis — resumo

| Variável | Vercel | Fly (servidor do jogo) |
|---|---|---|
| `NEXT_PUBLIC_GAME_SOCKET_URL` | ✅ | — |
| `NEXT_PUBLIC_WEAPON_FORGE` | opcional | — |
| `GAME_ALLOWED_ORIGINS` | — | ✅ (vazia = qualquer página conecta, com aviso no log) |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `WEAPON_AI` | — | ✅ / opcional |
| `MAP_SEED` | — | opcional |
| `PORT` | — | já definida no `fly.toml` (8080) |

## Rodar o servidor do jogo sozinho na sua máquina

```bash
npm run dev:game                         # TypeScript direto, porta 3001, lê o .env
npm run build:game && npm run start:game # como em produção: empacota em dist/ e roda
docker build -t your-magic-jogo . && docker run -p 8080:8080 your-magic-jogo   # a mesma imagem do Fly
```

Para testar a página contra ele: `NEXT_PUBLIC_GAME_SOCKET_URL=ws://localhost:3001/ws npm run dev`.

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Página abre, mas fica "conectando" | `NEXT_PUBLIC_GAME_SOCKET_URL` errada ou sem redeploy na Vercel; teste o `/health` |
| Log do Fly mostra `origem recusada: https://...` | essa origem falta em `GAME_ALLOWED_ORIGINS` (`fly secrets set ...`) |
| Dois amigos na "mesma" sala não se veem | mais de uma máquina no Fly: `fly scale count 1` |
| Build da Vercel falha em "Running TypeScript" | erro de tipo no código da aplicação (os testes ficam fora do build: `tsconfig.build.json`) |
