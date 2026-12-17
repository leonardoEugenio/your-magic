---
name: pixel-art
description: Cria arte em pixel art pro Your Magic (personagens, tiles de chão e parede, itens, armas, construções do time, efeitos de magia) desenhada em código e salva como PNG + JSON de spritesheet do PixiJS em public/sprites/. Use quando pedirem "cria um personagem", "sprite", "pixel art", "arte do boneco", "tile", "textura", "item novo", "arma nova", "construção", "efeito de magia", "deixar o jogo mais bonito" ou acionarem /pixel-art.
---

# Pixel art do Your Magic

Toda a arte é **código** que desenha numa tela pequena de verdade (1 pixel = 1 pixel do sprite). O kit faz o volume
(luz, sombra, contorno) sozinho a partir de rampas de cor, e o gerador salva o PNG e o JSON que o PixiJS carrega.
Nada de imagem gerada por IA, nada de borrão: cada pixel é escolhido.

## Onde fica cada coisa

| caminho | o que é |
|---|---|
| `kit/pixel.mjs` | núcleo: `Tela` (r, e, p, linha, poli, colar, espelhada, trocarRampa), `PALETA`, `sombrear`, `sombraChao`, `sprite`, `folha`, PNG |
| `kit/previa.mjs` | fonte 5x7 e prancha de conferência |
| `kit/gerar.mjs` | roda a arte e salva tudo |
| `kit/ver.mjs` | amplia quadros escolhidos (pra conferir pixel por pixel) |
| `arte/personagens/aventureiro.mjs` | molde de personagem: 4 direções, parado (2) e andar (4), uma folha por time |
| `arte/tiles/caverna.mjs` | chão (4 variações), sombra de parede, parede (topo, frente, borda), rocha, rachadura, enfeites |
| `arte/itens/itens.mjs` | espada, picareta, pistola, bomba, baú, coração de vida, poção de vida |
| `arte/construcoes/base-do-time.mjs` | muro e portão (inteiro e rachado), bandeira tremulando |
| `arte/cenas/exemplo.mjs` | cena montada só pra prévia (confere se tudo combina) |
| `prontos/` | **a arte já aprovada**, pronta pra usar (PNG + JSON), mesma estrutura de `public/sprites/` |
| `previa/` | pranchas ampliadas, `cena-exemplo.png` e `galeria.html` (animações rodando) |
| `public/sprites/<pasta>/<nome>.png/.json` (na raiz do projeto) | o que o gerador escreve e o jogo carrega |

## Instalar num projeto

1. A pasta `pixel-art/` inteira vai em `<projeto>/.claude/skills/pixel-art/` (o gerador acha a raiz do projeto três pastas acima dele).
2. Se `public/sprites/` ainda não existe no projeto, copie o conteúdo de `prontos/` pra lá. Ou rode o gerador, que refaz igual.
3. Precisa só do Node (18 ou mais novo). Sem pacote nenhum pra instalar.
4. Se o projeto tem ESLint, deixe `.claude/skills/**` fora da checagem (os arquivos do kit não seguem as regras do app).
5. Peça nova aprovada: gere, confira e copie também pra `prontos/`, pra a skill levar junto na próxima vez.

## A arte que já existe (aprovada, não refazer)

- **Personagens:** `personagens/aventureiro-vermelho` e `-azul`: 4 direções, `parado` e `andar`. Pra variar o cabelo e a pele, mude o `LOOK`
  (ex.: `cabelo: 'cabeloLoiro', pele: 'peleMorena'`), não o desenho.
- **Cenário:** `tiles/caverna` (chão, parede, rocha, rachadura, enfeites de cristal, cogumelo, ossos e pedras) e `construcoes/base-<time>`
  (muro, portão, bandeira).
- **Itens:** `itens/itens`: `espada`, `picareta`, `pistola`, `bomba`, `bau`, `coracao`, `pocao-vida`, `pocao-vida-pequena`, `pocao-vida-media`, `pocao-vida-grande`.
- **Efeitos:** `efeitos/bolhas-cura` (16x24, por cima do boneco, âncora nos pés, animação `bolhas-cura` de 8 quadros a 12 fps).
- Peça nova tem que combinar com essas: mesma paleta, mesma luz, mesmo tamanho de pixel. Ponha a peça nova na `cena-exemplo` e compare.

Comandos (da raiz do jogo):
- `node .claude/skills/pixel-art/kit/gerar.mjs` gera tudo; `... gerar.mjs aventureiro` só os arquivos com esse nome.
- `node .claude/skills/pixel-art/kit/ver.mjs arte/personagens/aventureiro.mjs baixo-parado-0,direita-andar-1` amplia 16x em `previa/ver.png`.

## Como criar uma peça nova (sempre nesta ordem)

1. **Ache o molde mais parecido** e copie o arquivo pra `arte/<pasta>/<nome>.mjs` (personagem novo: comece do aventureiro e mude o `LOOK`
   e o desenho; monstro: comece do aventureiro e troque o corpo; item: copie uma função de `itens.mjs`).
2. **Defina o tamanho pela grade**: o tile do jogo é 16x16 (`TILE_PX` em `app/lib/map-chunks.ts`). Tudo tem a mesma densidade de pixel.
3. **Desenhe com a cor-BASE das rampas** (`base('vermelho')`). Detalhe fino (olho, brilho, mecha) com tom fixo (`tom('cabeloCastanho', 0)`) ou `TINTA`.
4. Rode o gerador **só desse arquivo**, abra a prancha em `previa/` com o Read (é imagem) e o `ver.mjs` nos quadros que importam.
5. Corrija olhando a imagem. Mostre pra pessoa a prancha e a `cena-exemplo.png` (ponha a peça nova na cena, se for de mapa).
6. Se a pessoa pedir pra usar no jogo, veja "Levar pro jogo" abaixo.

## Regras que deixam bonito (siga todas)

**Tamanho e grade**
- Tile 16x16. Personagem 16x24 (um tile de largura; a cabeça invade o tile de cima), âncora nos pés `{x: 0.5, y: 1}`.
  Monstro grande: 32x32 ou 32x40. Item e arma: 16x16. Projétil: 8 a 12. Explosão: 24 a 32.
- Só número inteiro de pixel. Nada de escala no meio do caminho: o jogo amplia por inteiro, sem suavizar (`scaleMode: 'nearest'`).
- Deixe **1 pixel livre em volta** do desenho: o contorno precisa de lugar.

**Cor**
- Só cores das rampas de `PALETA` (4 tons: luz, base, sombra, sombra funda; a sombra puxa pro roxo, a luz pro amarelo).
  Cor nova = rampa nova com `novaRampa('nome', [luz, base, sombra, funda])`, seguindo o mesmo jeito.
- A caverna é fria e roxa. **Personagem, item e magia são quentes e saturados**, senão somem no chão.
- Cor do time só na bandana/túnica/faixa (rampas `vermelho` e `azul`): o time se lê de longe. Pra trocar o time, `trocarRampa('vermelho', 'azul')`
  ou gere a folha passando o time no `LOOK`.
- Nada de anti-aliasing nem degradê. Transição = pontilhado (`pontilhado: true` no sombrear, só em peça grande).

**Volume (o `sombrear` faz; saiba o que ele faz)**
- Luz vem de cima. Borda de cima com o vazio = luz; de baixo = sombra; embaixo de outra peça = sombra de contato (rosto sob o cabelo).
- `luz: 'cima'` pra boneco de frente/costas (simétrico); `'cima-esq'` pra perfil, item e construção.
- Contorno **seletivo**: na cor escura do próprio material, não preto puro. Tiles do chão e da parede **não** têm contorno (emendam).
- Personagem pequeno: sem pontilhado (vira sujeira). Peça grande (rocha, cristal, monstro grande): com pontilhado.

**Personagem**
- Cabeça grande (12 de largura em 16), olho de 1x2 pixels com brilho de 1 tom, bochecha de 1 pixel rosa. Silhueta legível em preto.
- Direções: `baixo`, `cima`, `direita` desenhadas; `esquerda` = espelho da direita (o molde já faz).
- Animação: `parado` 2 quadros (respira: tronco desce 1 px), `andar` 4 quadros a 8 fps (pé à frente, passa, outro pé, passa; o corpo sobe 1 px na passada).
  Braço balança ao contrário da perna. Ataque/golpe: 3 quadros (prepara, golpe com o braço esticado, volta), 12 fps.
- Pés presos ao chão: só o tronco e a cabeça sobem e descem. Sombra oval no chão com `sombraChao` (não recebe contorno).

**Tiles**
- Chão: base lisa + salpicado sutil + no máximo 2 pedrinhas, longe da borda (emenda sem costura). 4 variações, escolhidas pela posição.
- Parede em 3/4: topo de lajes desencontradas; com chão embaixo, mostra a **face** de tijolo (mais escura que o topo); com chão em cima, filete claro.
- Chão logo abaixo de parede: sombra de 3 a 4 linhas (`chao-sombra`). Esses casos são os mesmos de `app/lib/tile-art.ts` (`front`, `rim`, `shadow`).

**Efeito de magia (quando for criar)**
- Sem contorno (é luz): monte com `new Tela(w, h)` e pinte os tons à mão, sem `sombrear`. Miolo claro, anéis escurecendo pra fora,
  3 ou 4 faíscas. 4 quadros em loop a 12 fps; explosão toca uma vez (6 quadros, a última vira fumaça).
- Elemento = rampa: fogo `fogo`, gelo/raio `magia`, veneno/cura `verde`, arcano `cristal`. Magia nova gerada pela IA do jogo pode escolher
  só a rampa e reaproveitar a mesma forma.

**Não fazer**
- Desenhar em resolução grande e reduzir (fica borrado). Usar `Math.random` (use `sorte(semente)`: a arte sai sempre igual).
- Cor fora das rampas no meio do corpo (não sombreia e fica chapada). Detalhe menor que 1 pixel.
- Contorno preto puro em tudo, sombra mole com transparência em degradê, texto dentro do sprite.

## Checklist antes de mostrar
- [ ] Na `cena-exemplo.png` (zoom 4x, parecido com o jogo), a peça se destaca do chão roxo e lê de longe.
- [ ] A silhueta diz o que é sem as cores.
- [ ] Animação: nenhum quadro "pula" (abra `previa/galeria.html` no navegador do app).
- [ ] Tile repetido lado a lado não mostra costura nem padrão óbvio.
- [ ] O JSON tem as animações com o nome certo (`<direção>-<ação>`), e a âncora está nos pés pra quem anda.

## Levar pro jogo (PixiJS 8)

O JSON é o formato de spritesheet do PixiJS (frames, âncora por quadro e `animations`):

```ts
import { Assets, AnimatedSprite, Sprite } from "pixi.js";
const sheet = await Assets.load("/sprites/personagens/aventureiro-vermelho.json");
sheet.textureSource.scaleMode = "nearest";               // pixel nítido
const boneco = new AnimatedSprite(sheet.animations["baixo-andar"]);
boneco.animationSpeed = 8 / 60; boneco.play();          // 8 fps
const tiles = await Assets.load("/sprites/tiles/caverna.json");
const chao = new Sprite(tiles.textures["chao-0"]);
```

Onde o jogo encaixa (é mudança de arquitetura: **pergunte antes**, como manda o CLAUDE.md do projeto):
- **Tiles**: `app/lib/tile-paint.ts` pinta cada célula no canvas do pedaço do mapa; dá pra trocar a árvore de retângulos por `drawImage` do PNG,
  escolhendo o quadro pelos mesmos casos (`front`, `rim`, `shadow`, `cracked`).
- **Construções**: `app/lib/structure-art.ts` já diz "quando as texturas chegarem, é aqui": a chave `structure/muro` vira o quadro `muro` da folha do time.
- **Jogador**: hoje é SVG em React (`app/components/cave/player-sprite.tsx`), com pose `parado`/`andando`/`batendo`/`dash` e direção do olhar
  (`lookDirection`). O caminho mais simples é um `<canvas>` ou `<div>` com o quadro do PNG (`image-rendering: pixelated`) escolhido por pose e direção;
  o melhor é desenhar no PixiJS junto do mapa.
- **Arma na mão**: a mão do aventureiro fica em x 13 (frente/costas) ou x 9 (perfil), y 15. A arma é um sprite à parte, girado pela mira.
