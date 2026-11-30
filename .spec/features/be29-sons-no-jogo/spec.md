# Spec: Sons no jogo — distância, direção e parâmetros por som

> feature: be29-sons-no-jogo
> status: rascunho

## Contexto

A be24 gerou e aprovou os sons dos equipamentos (`.claude/skills/gerar-audio/prontos/`) e a regra pura de volume e lado
(`app/game/sound.ts`), mas nada toca no jogo. Esta feature liga os sons à partida multiplayer:

- **Sons do mundo** (tiro, flecha voando, flecha acertando, explosão, bloco quebrando, dash, clique da mineradora): o
  servidor, que é a autoridade, registra cada um na posição em que aconteceu e manda para **cada jogador só o que ele ouve**
  (até o alcance do som), com a posição relativa. O navegador toca mais baixo quanto mais longe e do lado de onde veio.
- **Sons do próprio jogador** (acerto em jogador e dano recebido): são processados no navegador, a partir da view, porque
  são ações direto no jogador (pedido do usuário): acerto quando o contador de acertos sobe, dano quando a vida cai.
- **Cada som tem parâmetros** num catálogo só: arquivos (variações aprovadas), volume, altura (pitch) e quanto ela varia,
  e o perfil de audição (alcance, volume cheio até, curva da queda, quanto vai para o lado).
- **Desempenho**: cada arquivo é baixado e decodificado uma vez; há limite de sons simultâneos; o mesmo som repetido em
  menos de 40 ms toca uma vez; tocar um som não re-renderiza o React.

## Histórias

### US-090 — Ouvir o que acontece por perto

Como jogador, quero ouvir as ações dos outros jogadores e as minhas, mais baixo quanto mais longe e do lado de onde vêm,
para saber o que está acontecendo fora da tela e de onde.

#### AC-290 — Cada ação do mundo registra o seu som na posição em que aconteceu

- **Dado** uma caverna com jogadores
- **Quando** alguém dispara uma arma de distância, o Arco solta uma flecha, a flecha do Arco bate numa parede ou num jogador, explode um C4, uma mina ou a bateria, um golpe ou tiro quebra um bloco, alguém dá um dash ou a mineradora produz um minério
- **Então** a caverna registra, respectivamente, `tiro`, `flecha-voo`, `flecha-acerta`, `bomba`, `bloco-quebra`, `dash` ou `clique-mineradora`, na posição do acontecimento (o bloco que a explosão quebra não registra `bloco-quebra`: a explosão já tem o som dela)

#### AC-291 — Cada jogador recebe só os sons que estão ao alcance

- **Dado** sons registrados na caverna
- **Quando** o servidor monta o que cada jogador ouve
- **Então** cada jogador recebe os sons cuja distância até ele é menor que o alcance do som (inclusive os dele mesmo), com a posição relativa a ele (`dx`, `dy`); quem está além do alcance não recebe; e a fila de sons é esvaziada depois do envio

#### AC-292 — O navegador toca com o volume da distância e o lado da direção

- **Dado** um som ouvido a (`dx`, `dy`) células de quem ouve
- **Quando** o navegador calcula como tocar
- **Então** o volume é o volume do som × a queda pela distância do perfil de audição e o lado (pan) é o da direção: fonte à esquerda dá pan negativo, à direita positivo, em cima ou embaixo 0

### US-091 — Sons das ações direto no jogador

Como jogador, quero ouvir quando acerto alguém e quando levo dano, sempre no centro e sem depender do servidor, para ter
resposta imediata.

#### AC-293 — Acertar alguém toca o som de acerto, no centro

- **Dado** o contador de acertos do jogador na view
- **Quando** ele sobe
- **Então** toca `acerto-jogador` no volume do catálogo e com pan 0; a primeira view e views com o mesmo contador não tocam

#### AC-294 — Levar dano toca o som de dano, no centro

- **Dado** a vida do próprio jogador na view
- **Quando** ela cai
- **Então** toca `dano-recebido` no volume do catálogo e com pan 0; a primeira view, a vida igual e a vida subindo (renascer) não tocam

### US-092 — Cada som com seus parâmetros e balanceado

Como dono do produto, quero que cada som carregado tenha volume, altura, lado e alcance definidos num lugar só, e que os
sons já venham equilibrados entre si, para ajustar sem mexer em código de jogo.

#### AC-295 — Todo som do catálogo tem parâmetros válidos e arquivos que existem

- **Dado** o catálogo de sons do jogo
- **Quando** ele é validado
- **Então** cada som do catálogo (os 9 da be29 e os que vierem depois) tem pelo menos um arquivo que existe em `public/sounds/`, volume entre 0 e 1, altura entre 0,5 e 2, variação de altura entre 0 e 0,2 e perfil de audição válido; e cada arquivo em `public/sounds/` é uma variação aprovada na skill gerar-audio

#### AC-296 — Os sons saem equilibrados: a explosão é a mais alta e o clique o mais baixo

- **Dado** o volume médio medido de cada arquivo (em dB) e o volume do catálogo
- **Quando** se calcula o volume efetivo de cada som (medido + ganho do volume do catálogo)
- **Então**, entre os 9 sons de combate, a explosão é o som mais alto, o clique da mineradora o mais baixo, o tiro fica acima de flecha, dash e bloco, e a diferença entre o mais alto e o mais baixo é de no máximo 15 dB

### US-093 — Som sem pesar no jogo

Como jogador, quero que o som não deixe o jogo mais lento, para continuar jogando liso mesmo com muita ação.

#### AC-297 — Cada arquivo é decodificado uma vez e há limite de sons ao mesmo tempo

- **Dado** o tocador de sons do navegador
- **Quando** o mesmo arquivo é tocado várias vezes, mais de 12 sons tocam ao mesmo tempo, ou o mesmo som é pedido de novo em menos de 40 ms
- **Então** o arquivo é baixado e decodificado uma vez só; acima de 12 sons simultâneos o novo é ignorado; e o repetido em menos de 40 ms também

#### AC-298 — A altura varia um pouco a cada toque, dentro do parâmetro

- **Dado** um som com altura `pitch` e variação `pitchVariance`
- **Quando** ele toca várias vezes
- **Então** a velocidade de reprodução fica sempre entre `pitch × (1 − pitchVariance)` e `pitch × (1 + pitchVariance)`, e as variações aprovadas do som se alternam

## Fora de escopo

- Paredes abafarem o som, eco, som de fundo/música, volume geral nas configurações do jogador.
- Sons das magias geradas pela IA (o catálogo e o perfil de audição já servem para elas depois).
- Diferença entre telhado e chão para o som.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-190 | Acerto e dano são processados no navegador a partir da view (contador de acertos e vida), não como eventos do servidor; por isso os outros jogadores não ouvem o "pim" de dano de alguém | confirmada | pedido do usuário em 2026-11-29 |
| ASM-191 | O contador de acertos passa a contar acerto de qualquer arma em inimigo (antes só tiro), para o som de acerto valer para golpe, dash e C4 também | aberta | — |
| ASM-192 | Os arquivos vão para `public/sounds/` em WAV mono 44,1 kHz (sem perda, decodifica rápido e o navegador inteiro aceita); total ~0,6 MB, baixados uma vez | aberta | — |
| ASM-193 | Balanceamento: o volume de cada som sai do volume médio medido do arquivo (RMS) e de um alvo por tipo — explosão é a referência (volume 1, −22,8 dB), tiro e dano −24, acerto −25, flecha/dash/bloco −27 (o bloco repete muito), clique −30 — com volume geral 0,8 | aberta | — |
| ASM-194 | "Arco" é a arma com flecha (como a tela já decide o desenho); toda outra arma de distância usa o som de tiro | aberta | — |
| ASM-195 | `flecha-acerta` toca quando a flecha bate em parede, rocha, borda ou jogador; acabar o alcance em campo aberto não toca | aberta | — |
| ASM-196 | Limites de desempenho: até 12 sons simultâneos e o mesmo som em menos de 40 ms toca uma vez | aberta | — |

## Perguntas em aberto

Nenhuma.
