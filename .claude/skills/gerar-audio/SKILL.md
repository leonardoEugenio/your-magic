---
name: gerar-audio
description: Gera efeitos sonoros de combate do Your Magic (socos, impactos, explosões, dash, passos, tiros, projéteis, carregamento de magia, cura, blocos rachando/quebrando) com o Mirli (antigo Soundbox) via MCP, localmente, em WAV, 5 variações por efeito, organizados por categoria e apresentados numa galeria para aprovação. Também busca referências na internet (Freesound CC0 e Pixabay, por palavras-chave em inglês), mostra 3 para a pessoa escolher e gera versões locais a partir da escolhida (mutações com ffmpeg + geração no Mirli). Use quando pedirem "gera som", "efeito sonoro", "SFX", "áudio do jogo", "som de explosão/soco/dash/tiro", "biblioteca de sons" ou acionarem /gerar-audio.
---

# Áudio do Your Magic (Mirli via MCP)

O Mirli (era "Soundbox"; o repositório, o comando e as ferramentas MCP ainda se chamam `soundbox`) é um gerador de áudio
**local**: roda na máquina e escreve WAV em `~/.mirli`. Esta skill transforma o pedido em sons de combate e para na
**aprovação**: ela **não** coloca som nenhum no jogo.

## Onde fica cada coisa

| caminho | o que é |
|---|---|
| `.mcp.json` (raiz) | registra o servidor `soundbox` em `http://127.0.0.1:17494/mcp` |
| `efeitos.json` | catálogo: categorias → efeitos → `prompt` (inglês) e `duracao_s`. Efeito novo entra aqui primeiro |
| `kit/gerar.mjs` | gera as variações pelo Mirli (API HTTP) e escreve o lote; **retoma** de onde parou (variação já existente no Mirli não é refeita) |
| `kit/organizar.mjs` | copia os WAVs do Mirli para a biblioteca, com um `.json` de metadados por variação. Nunca sobrescreve |
| `kit/galeria.mjs` | monta `biblioteca/galeria.html` para ouvir e comparar as variações (e as referências, se houver) |
| `kit/referencias.mjs` | `buscar`: procura no Freesound (só CC0) e no Pixabay e baixa 3 referências; `mutar`: gera variações locais `-mN` de uma referência com ffmpeg |
| `biblioteca/<categoria>/<efeito>/referencias/ref-N.wav` | referências baixadas, com `ref-N.json` (fonte, autor, link, licença). Fora do git |
| `biblioteca/<categoria>/<efeito>/originais/<efeito>-vN.wav` | as variações geradas, **intocadas** (fora do git, ver abaixo) |
| `biblioteca/aprovados.json` | `{ "<categoria>/<efeito>": "<efeito>-vN" }` ou uma lista `["<efeito>-v1", "<efeito>-v2"]` quando o jogo sorteia entre variações |
| `prontos/<categoria>/<efeito>-vN.wav` | cópia de cada variação aprovada (versionada, como os `prontos/` da skill pixel-art) |

Categorias (pastas): `socos-impactos`, `explosoes`, `dash-movimento`, `disparos-projeteis`, `carregamento`, `colisoes-blocos`, `maquinas`.

## Multiplayer: o som é seco, a distância é do jogo

Um som é ouvido por quem está até um alcance da fonte, mais baixo quanto mais longe. Por isso:
- **Prompt seco**: todo efeito pede `close mic, dry, no reverb` (sem "in a cave"). Eco ou distância embutidos no arquivo ficam errados de perto.
- **Perfil de audição** em cada efeito (`audicao` no `efeitos.json`): `range` (até onde se ouve, em células; a visão é 9),
  `fullVolumeRange` (até onde sai cheio), `volume` (0 a 1) e `falloff` (`linear` ou `suave`). É o mesmo tipo `SoundProfile`
  de `app/types/sound.ts`, validado por `soundProfileSchema` (`app/lib/sound-schema.ts`); o volume a uma distância sai de
  `hearingVolume` (`app/game/sound.ts`). Efeito novo ganha perfil; som alto (explosão) ouve-se longe, som de detalhe (clique) perto.
- **Estéreo**: o lado (esquerda/direita) vem da posição da fonte, pelo `pan` do perfil (0 a 1, padrão 0,8; som de interface = 0)
  e `hearingPan`/`hearingAt` em `app/game/sound.ts`. Por isso, ao levar um som aprovado pro jogo, gere uma cópia **mono** ao lado
  (`ffmpeg -i <efeito>-vN.wav -ac 1 <efeito>-vN-mono.wav`): o estéreo do arquivo brigaria com o pan do jogo.
- **Ouvinte** (`ouvinte` no efeito, opcional): `atacante` = só quem causou (confirmação de acerto); `atingido` = quem levou, cheio,
  e os outros pelo perfil. Sem o campo, todos no alcance.

## 0. Preparar (só na primeira vez)

1. **Mirli rodando.** Teste: `curl -s http://127.0.0.1:17494/api/health` (responde `{"status":"ok", "device": ...}`).
   Nesta máquina ele está instalado do código-fonte em `~/dev/soundbox` (fora do repositório do jogo). Para subir, deixe rodando
   em segundo plano:
   `cd ~/dev/soundbox && MIRLI_AUDIOCPP_BIN=$HOME/.mirli/bin/audiocpp/v0.9.3/audiocpp_cli node server/dist/cli.js`
   - **Por que a v0.9.3:** o audio.cpp 0.9.4 em diante exige GLIBC 2.43 e o Linux Mint 22.1 tem a 2.39 (o som falha com
     "`GLIBC_2.43' not found`"). A 0.9.3 pede só a 2.38. Sem a variável, o servidor pega a versão mais nova instalada.
     Para conferir outra versão: `objdump -T <binário e .so> | grep -o 'GLIBC_2\.[0-9]*' | sort -uV | tail -1`.
     Instalar uma versão: `node server/dist/cli.js model install audiocpp --version v0.9.3` (com o `v`).
   - **Não use `npx soundbox`**: se o build local falhar, o npx baixa do registro um pacote `soundbox` que não tem nada a ver.
   - Instalação do zero (pergunte antes, é software de terceiros; a pessoa roda com `!` se o auto mode bloquear):
     `git clone https://github.com/HamSanders/soundbox ~/dev/soundbox && cd ~/dev/soundbox && npm ci --no-audit --no-fund && npm run build && node server/dist/cli.js model install audiocpp`.
     Se o `npm ci` cair com falha de segmentação, rode de novo (ou com `--maxsockets=4`).
   - Sem GPU (`device: "cpu"`): funciona, mas cada som leva minutos em vez de segundos. Gere em lotes pequenos.
2. **MCP.** O `.mcp.json` já aponta para o servidor. Depois de subir o Mirli, a pessoa precisa reiniciar o Claude Code (ou rodar `/mcp`)
   e aprovar o servidor `soundbox`. As ferramentas aparecem como `mcp__soundbox__soundbox.*` (podem vir adiadas: carregue com ToolSearch
   `soundbox` numa chamada só). Se `SOUNDBOX_API_TOKEN` estiver definido, o `.mcp.json` precisa do header `Authorization: Bearer <token>`.
3. **Modelo de efeitos instalado.** O único de efeitos (`category: "sfx"`) é `audiocpp-stable-audio-3-sfx` (~2,5 GB, licença
   condicional, ver passo 1). Baixar só com o "sim" da pessoa: `curl -X POST -H 'X-Soundbox: 1' http://127.0.0.1:17494/api/models/audiocpp-stable-audio-3-sfx/download`
   e acompanhe o job em `GET /api/jobs/<id>`. O app pede confirmação da licença antes de usar: quem aceita é a pessoa.

## 1. Licença: verificar ANTES de gerar (obrigatório, toda sessão)

O jogo é para uso comercial. Chame `soundbox.list_models` (ou `GET /api/models`) e leia, de cada modelo de efeitos, o campo de uso comercial (`license.commercial`):

| uso comercial | o que fazer |
|---|---|
| `yes` | pode usar. Registre o nome e a licença no lote |
| `conditional` | **pare e mostre a condição para a pessoa** antes de gerar. Ex.: o Stable Audio 3.0 SFX usa a Stability AI Community License, que libera uso comercial só abaixo de US$ 1 mi de receita anual (acima disso exige licença Enterprise). Só siga com o "ok" dela |
| `no` ou ausente | não use para o jogo. Sem licença conhecida = não comercial |

Não confie nesta tabela para o nome do modelo: as licenças mudam, então leia sempre o retorno do `list_models` (e o cartão do modelo
no app, que tem o texto da licença). Escreva no lote `modelo`, `licenca` e `uso_comercial`: vai para o `.json` de cada som.
O resumo do Mirli não é parecer jurídico: avise isso uma vez ao apresentar a galeria.

## 2. Gerar (5 variações por efeito)

1. Escolha os efeitos no `efeitos.json` (pedido vago como "gera os sons de combate" = todos; "som de explosão" = a categoria `explosoes`).
   Efeito que não está no catálogo: acrescente com prompt em inglês e duração curta (0,3 a 2 s) e mostre o prompt na resposta.
2. Para cada efeito, gere **5 variações** com `soundbox.generate`, uma chamada por variação (o `variations` vai só até 4, e seed fixa
   deixa o som reproduzível):
   - `prompt` e `duration_s` do catálogo; `model` = o modelo aprovado no passo 1
   - `seed` = `1000 * <posição do efeito na categoria> + N` (N = 1 a 5), para não repetir seed entre efeitos
   - `tags`: `["your-magic", "<categoria>", "<efeito>"]` (deixa achar no app do Mirli)
   - **Elétrico sutil sem chiado**: "static", "fizz" e "crackle" viram ruído; "faint soft electric hum underneath" dá um tom limpo por baixo.
   - **Som que repete muito tem que ser agradável**: bloco quebrando é um "tok" seco e curto ("satisfying short dry knock... single clean tok clack, pleasant"), não escombros ("shattering", "rubble" e "crumbling" soam ruins de ouvir mil vezes).
   - **Uma ação por efeito.** Prompt que narra uma sequência ("bow releasing an arrow, arrow flying") sai com o fim junto
     (a flecha vinha com o impacto e foi recusada). Separe em efeitos: `flecha-voo` (só o voo) e `flecha-acerta` (só o impacto).
   - Sem `negative_prompt`: o Stable Audio 3.0 SFX não aceita (`supports.negative_prompt: false`). Ponha "no music, no voice" no próprio prompt se precisar.
   **Sem o MCP carregado**, o atalho é o script (retoma sozinho se a sessão cair, e roda em segundo plano):
   `node .claude/skills/gerar-audio/kit/gerar.mjs <scratchpad>/lote.json <categoria/efeito> [...]`.
   Lotes em paralelo não aceleram: o Mirli tem uma fila só e o processador é o mesmo.
3. Cada chamada do MCP devolve o caminho absoluto do WAV. (Pela API HTTP, `POST /api/generate` devolve um job; o som pronto está em
   `GET /api/sounds/<id>` e o arquivo em `~/.mirli/sounds/<id>.wav`.) A duração pode sair menor que a pedida: o Mirli corta o silêncio
   do fim. Anote num lote em `<scratchpad>/lote-audio.json`:
   `{ categoria, efeito, variacao, arquivo, prompt, seed, modelo, licenca, uso_comercial, id_mirli }`.
4. Na CPU leva uns 25 s por som de 2 s (medido aqui): 5 variações ≈ 2 min por efeito. Gere uma categoria por vez e conte para a pessoa o que já saiu.

## 2b. A partir de uma referência da internet (Freesound + Pixabay)

Use quando a pessoa pedir um som "parecido com algo de verdade", disser "busca uma referência" ou quando o prompt puro
não estiver dando certo. É o fluxo padrão de pedido novo se `FREESOUND_API_KEY` ou `PIXABAY_API_KEY` estiver definida.

**Chaves** (no `.env` da raiz; nomes no `.env.example`): `FREESOUND_API_KEY` (grátis em freesound.org/apiv2/apply) e/ou
`PIXABAY_API_KEY`. Rode os comandos com `node --env-file=.env ...`. Sem chave nenhuma, siga só com o passo 2.
**O Pixabay não documenta API de áudio** (só imagens e vídeos): o script tenta a rota `PIXABAY_AUDIO_URL`
(padrão `https://pixabay.com/api/audio/`) e, se ela não devolver sons, avisa e segue só com o Freesound. Diga isso à pessoa
se o Pixabay for pulado.

1. **Palavras-chave em inglês.** Traduza o pedido para 2 a 5 palavras de material + ação (ex.: "cura com sininho" →
   `small bell ding heal`; "porta de pedra" → `stone door slide`). Nada de nome de jogo ou marca. O efeito precisa estar
   no `efeitos.json` (acrescente com prompt e `duracao_s`, como no passo 2.1).
2. **Buscar 3 referências:**
   `node --env-file=.env .claude/skills/gerar-audio/kit/referencias.mjs buscar <categoria/efeito> "<palavras>" [--max-s 3]`
   Saem `ref-N.wav` (+ `.json`) em `biblioteca/<categoria>/<efeito>/referencias/`, alternando as fontes. Freesound entra
   só com CC0; Pixabay com a Pixabay Content License (uso comercial e modificação liberados, revenda do arquivo cru proibida).
   Rode a galeria (passo 4) e mostre as 3 numa tabela: `ref-N`, fonte, título, autor, duração, licença e o caminho absoluto.
   **Pergunte qual vira a base** (ou se busca de novo com outras palavras). Pare aí até a resposta.
3. **Gerar a partir da escolhida, pelos dois caminhos:**
   - **Mutações (ffmpeg):** `node .claude/skills/gerar-audio/kit/referencias.mjs mutar <categoria/efeito> ref-N [--quantas 5]`
     → `originais/<efeito>-m1..m5.wav`, cada uma com tom, tempo, equalização, filtros e ganho levemente sorteados por seed
     (a receita fica no `.json`). Soam como a referência, mas não são a mesma gravação.
   - **Original no Mirli:** o modelo de efeitos não aceita áudio de entrada (`supports.cover: false`), então a base entra
     pelo texto: reescreva o `prompt` do efeito no `efeitos.json` descrevendo o som da referência (título, tags do `ref-N.json`
     e o que se ouve), ajuste `duracao_s` para perto da duração dela (até 2 s), grave `"referencia": "ref-N"` no efeito e
     gere as 5 variações como no passo 2 (`gerar.mjs`) e organize (passo 3). Saem `v1..v5`, 100% geradas aqui.
4. Galeria (passo 4) com as `-mN` e as `vN` lado a lado. A aprovação é igual: qualquer nome (`cura-plin-m3`, `cura-plin-v2`) vale
   no `aprovados.json`.

Nunca aprove nem copie para `prontos/` um `ref-N` cru: ele é material de terceiros. Só o que foi gerado ou mutado aqui vai adiante.

## 3. Organizar (manter os originais)

```bash
node .claude/skills/gerar-audio/kit/organizar.mjs <scratchpad>/lote-audio.json
```

- **Copia**, não move: o original continua no `~/.mirli` (biblioteca do app) e a cópia na pasta `originais/` não é editada nunca.
- Cortar silêncio, normalizar ou converter (ex.: para `.ogg`) só **depois** da aprovação, em arquivo novo ao lado (`<efeito>-vN-editado.wav`),
  com `ffmpeg`. O original fica.
- Variação que já existe não é sobrescrita: para refazer, gere com outra seed e use o próximo número (`v6`, `v7`...).

## 4. Apresentar para aprovação

```bash
node .claude/skills/gerar-audio/kit/galeria.mjs
```

Som recusado ("não gostei"): mude o prompt no catálogo, mova a pasta do efeito para `biblioteca/_recusados/<categoria>/` (os originais
ficam) e gere de novo. Os metadados das recusadas também são versionados: registram o que não funcionou.

Abra `biblioteca/galeria.html` no navegador (`xdg-open` ou o caminho absoluto em `file://`). Na resposta:
- tabela por categoria: efeito, quantas variações saíram, modelo e `uso_comercial`
- o caminho absoluto da galeria e o aviso de licença do passo 1
- pergunte qual variação fica em cada efeito, ou o que refazer (prompt novo, mais curto, mais grave...)

Quando a pessoa escolher: grave em `biblioteca/aprovados.json`, copie cada variação escolhida para `prontos/<categoria>/<efeito>-vN.wav`, rode a galeria de
novo (a escolhida fica marcada ✓). **Pare aí.**

## Não fazer

- **Não integrar no jogo** (nada em `public/`, `app/` ou hooks de som) sem a pessoa pedir. Levar o som para o jogo é outra tarefa e,
  se precisar de sistema de áudio novo, é mudança de arquitetura: pergunte antes, como manda o CLAUDE.md.
- Gerar com modelo de licença `no`/desconhecida, ou `conditional` sem o "ok" da pessoa.
- Apagar ou sobrescrever qualquer WAV de `originais/` ou do `~/.mirli` (`soundbox.delete_sound` só se a pessoa pedir).
- Instalar o Mirli ou baixar modelos sem perguntar.
- Baixar referência fora do `referencias.mjs` (ele filtra a licença) ou referência do Freesound que não seja CC0.
- Prompt com nome de jogo, marca ou som famoso ("som do Mario"): descreva material, ação e espaço.

## Git

`biblioteca/**/originais/` e `biblioteca/**/referencias/*.wav` ficam fora do git (`.gitignore` da skill): 5 variações de ~20 efeitos passam de 100 MB. Os originais ficam no disco
e no app do Mirli. Só `prontos/` (o aprovado) e os `.json` de metadados são versionados.
