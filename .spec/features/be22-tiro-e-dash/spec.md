# Spec: Tiro e dash — projétil com velocidade e largura, dash que fere o caminho todo

> feature: be22-tiro-e-dash
> status: rascunho

## Contexto

O tiro hoje é fino e rápido demais (Pistola a 30 células/s, a largura de um
ponto): difícil de ver e de acertar. O dash da Espada teleporta o boneco e só
fere a faixa no ponto final, então quem estava no caminho escapa. Além disso, o
próprio tiro some na sombra para quem disparou, acertar não dá retorno
nenhum, e levar dano não se sente na tela.

## Histórias

### US-074 — Tiro que se vê voar e tem largura

Como jogador, quero que o tiro ande pelo mapa numa velocidade que dá para ver e
tenha largura, para que eu consiga mirar, desviar e acertar.

#### AC-243 — O tiro anda na velocidade da arma, sem pular

- **Dado** uma arma de distância com velocidade `projectile_speed` (células por segundo)
- **Quando** o jogador dispara e passam `t` ms
- **Então** o projétil está a `projectile_speed × t / 1000` células da saída (com tolerância de 0,25 célula), na direção da mira, avançando em passos de no máximo 0,25 célula (não atravessa parede nem jogador de um passo para o outro)

#### AC-244 — A largura do tiro decide quem ele pega

- **Dado** um projétil de largura `projectileWidth` voando em linha reta
- **Quando** ele passa ao lado de um inimigo
- **Então** o inimigo leva o dano se o centro da célula dele ficar a no máximo `projectileWidth / 2 + 0,5` célula da linha do voo; mais longe que isso o tiro passa direto; aliado nunca é atingido

#### AC-245 — O tiro some no fim do alcance

- **Dado** um projétil disparado em campo aberto
- **Quando** ele chega ao fim do alcance da arma (`max_range`, contado como hoje) sem acertar nada
- **Então** ele sai da lista de projéteis da caverna (e da view de todos)

#### AC-246 — Velocidade e largura são campos editáveis da arma

- **Dado** a tabela da loja e uma arma vinda da IA
- **Quando** as armas são montadas
- **Então** o Arco tem velocidade 8 e largura 0,5, a Pistola velocidade 14 e largura 0,35; arma sem largura usa 0,35; a velocidade de qualquer arma fica entre 4 e 16 células/s e a largura entre 0,2 e 1 célula

#### AC-260 — O Arco atira a cada 600 ms

- **Dado** um jogador com o Arco da loja e pontos de matéria
- **Quando** ele dispara e tenta disparar de novo
- **Então** o segundo disparo não sai antes de 600 ms (antes 300 ms) e sai aos 600 ms, quando a flecha também já voltou sozinha

### US-075 — Flecha e bala em pixel art

Como jogador, quero ver a flecha e a bala desenhadas em pixel art, no mesmo
estilo do resto do jogo, para que o tiro seja bonito e fácil de reconhecer.

#### AC-247 — Cada tiro tem o seu desenho em pixel art, animado

- **Dado** a folha `public/sprites/efeitos/projeteis.png` + `.json`, gerada pela skill pixel-art
- **Quando** a tela desenha um projétil do Arco, da Pistola ou de outra arma de distância
- **Então** aparece o quadro da flecha, da bala ou do tiro genérico (`data-sprite` = `flecha` | `bala` | `tiro`), com pelo menos 2 quadros de animação, pixelado (sem suavizar), girado na direção do voo e com tamanho proporcional à largura do tiro

### US-076 — Dash que fere tudo no caminho

Como jogador da Espada, quero que o dash corte todo o caminho que eu percorro,
para que o golpe acerte quem estava na frente e não só quem ficou no ponto
final.

#### AC-248 — O dash dura um tempo e o boneco desliza

- **Dado** um jogador com a Espada pronta em campo aberto
- **Quando** ele dá o dash (Espaço ou clique)
- **Então** o boneco avança célula a célula na direção da mira (8 direções) na velocidade do dash: na metade da duração está no meio do caminho e termina ao completar a distância ou a duração; na diagonal ele cobre a mesma distância da reta (cada passo vale √2 células: 5 células viram 4 passos), na mesma duração; para antes de parede, rocha, bandeira ou jogador que bloqueie; durante o dash não anda nem ataca

#### AC-249 — Inimigo em qualquer ponto do caminho leva o dano

- **Dado** inimigos na faixa do trajeto (largura `dashWidth`, centrada no caminho), um logo no começo e outro perto do fim
- **Quando** o dash passa por eles
- **Então** os dois levam o dano do dash, inclusive o que ficou para trás do ponto final; inimigo fora da faixa não leva

#### AC-250 — Cada inimigo leva o dano uma vez por dash

- **Dado** um inimigo que continua na faixa durante vários passos do dash
- **Quando** o dash termina
- **Então** ele perdeu a vida de um golpe só; se a arma tiver `dashHitsPerEnemy` maior que 1, leva até esse número de golpes, um por passo

#### AC-251 — O inimigo atingido é empurrado

- **Dado** um inimigo atingido pelo dash, com `dashKnockback` = N
- **Quando** ele leva o dano
- **Então** ele é empurrado até N células na direção do dash, parando antes de parede, rocha, bandeira ou jogador

#### AC-252 — O dash atravessa até um número de inimigos

- **Dado** uma arma com `dashPierce` = 2 e três inimigos no caminho
- **Quando** o dash acerta o segundo
- **Então** o dash termina ali; o terceiro não leva dano

#### AC-253 — O dash espera o cooldown

- **Dado** um jogador que acabou de dar o dash
- **Quando** ele tenta outro antes de passar o `cooldown` da arma (contado do início do dash)
- **Então** o dash não sai; depois do cooldown sai

#### AC-254 — Os parâmetros da Espada

- **Dado** a Espada da loja
- **Quando** ela é montada
<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun) (distância 3 em 108 ms, empurrão de 3, espera de 3 s entre dashes) e pela be46 (dano do dash 33, AC-467). -->

- **Então** tem distância 3 células, duração 108 ms (≈ 27,8 células/s, a mesma velocidade de antes), dano em jogador 33, largura 3, empurrão de 3 células, atravessa até 3 inimigos, espera de 3 s entre dashes e efeito visual `raio`

### US-077 — O dash parece um raio reto e mágico

Como jogador, quero que o dash deixe um raio mágico reto com partículas, para
que ele seja bonito e mostre o caminho que cortou.

#### AC-255 — Raio reto, imponente, com relâmpagos e faíscas pelo caminho do dash

- **Dado** a folha `public/sprites/efeitos/raio-dash.png` + `.json`, gerada pela skill pixel-art, e um boneco que começou um dash
- **Quando** a tela recebe o dash novo (o contador de dashes muda, com o ponto de partida e a direção na view)
- **Então** aparece um raio reto, liso e opaco, de 1,5 célula de altura, do ponto de partida até onde o boneco está, na direção do dash (inclusive na diagonal), com um relâmpago em zigue-zague em cada célula do caminho, um semicírculo de energia em volta do boneco que liga com a cauda (também com relâmpago tremendo, e que some junto com a cauda), pelo menos 8 faíscas e um estouro no começo do dash, tudo em pixel art, e tudo some em cerca de 300 ms

### US-078 — O próprio tiro não some na sombra

Como jogador, quero ver o meu tiro até ele parar, mesmo dentro da sombra,
para saber aonde ele foi.

#### AC-256 — O tiro de quem disparou fica por cima da sombra

- **Dado** um jogador no jogo com a sombra ligada que dispara em direção a uma área escura
- **Quando** o projétil voa por células que o jogador não enxerga
- **Então** o desenho do projétil continua na tela até ele parar, por cima da sombra (no navegador, o ponto do centro do projétil é o próprio projétil, não a sombra)

### US-079 — Som quando o tiro acerta

Como jogador, quero ouvir um som quando o meu tiro acerta alguém, para saber
que acertei sem precisar olhar a vida do outro.

#### AC-257 — O servidor conta os acertos de quem atirou

- **Dado** um projétil voando
- **Quando** ele tira vida de um inimigo
- **Então** o contador de acertos (`hitsLanded`) de quem atirou sobe 1 e vai só na view dele; tiro em parede, no fim do alcance ou em aliado não conta

#### AC-258 — A tela toca o som de acerto

- **Dado** a tela do jogador
- **Quando** chega uma view em que o contador de acertos subiu
- **Então** toca o som de acerto uma vez; a primeira view (entrar no jogo) e views em que o contador não mudou não tocam nada

### US-080 — Levar dano se sente na tela

Como jogador, quero que a tela trema e os cantos fiquem vermelhos quando eu
levo dano, para perceber na hora que fui atingido.

#### AC-259 — Tela tremendo e cantos vermelhos ao levar dano

- **Dado** a tela do jogador
- **Quando** chega uma view em que a vida dele caiu
- **Então** a tela treme e aparece uma borda vermelha nos cantos (`data-hurt`) por cerca de 400 ms e depois some; um dano novo durante o efeito o recomeça; vida que sobe (renascer) não dispara nada

## Fora de escopo

- Som do dash, do golpe corpo a corpo e da explosão.
- Mudar o dano, o alcance, o preço ou a munição das armas (só velocidade e largura do tiro, os parâmetros do dash e os intervalos do Arco e da Pistola).
- Dash em armas geradas pela IA (só a Espada da loja tem dash).
- Mover o desenho dos projéteis para o PixiJS.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-140 | "O tiro deve ser uma entidade" = o projétil que já existe no servidor (`app/game/projectile.ts`) passa a andar pela velocidade × tempo, em sub-passos de no máximo 0,25 célula, e ganha largura; não vira uma classe ou sistema de entidades novo. | aberta | — |
| ASM-141 | Valores do tiro: Arco 8 células/s com largura 0,5; Pistola 14 células/s com largura 0,35. | confirmada | Confirmado pelo usuário (opção recomendada). |
| ASM-142 | A velocidade máxima cai de 30 para 16 células/s e vale também para as armas da IA; a largura é um campo opcional da arma (`projectileWidth`, padrão 0,35, de 0,2 a 1), fora do schema que a IA preenche. | aberta | — |
| ASM-143 | O dash anda ao longo do tempo, com um estado "dash em andamento" no boneco que o tick do servidor avança; mira em 8 direções como hoje; durante o dash o boneco não anda nem ataca. | confirmada | Confirmado pelo usuário: "Dash com duração real". |
| ASM-144 | (Valores trocados depois: 3 células em 108 ms, dano 33, empurrão de 3, espera de 3 s; ver AC-254.) Valores da Espada: 3 células em 180 ms, largura 3, empurrão de 1 célula, atravessa 3 inimigos, cooldown de 400 ms. A largura continua 3, mas agora vale no caminho todo, e por isso acerta muito mais que antes. | confirmada | Confirmado pelo usuário (opção recomendada). |
| ASM-145 | Inimigo bloqueando o caminho leva o golpe e o empurrão; se continuar bloqueando, o dash para antes dele. Passado o limite de inimigos atravessados, o dash termina na hora. | aberta | — |
| ASM-146 | O servidor já manda o próprio tiro na view mesmo em célula escondida (be17, AC-210). A causa de ele sumir para o jogador ainda não foi confirmada, e a suspeita é o desenho no navegador (camada ou tamanho). A tarefa investiga no navegador antes de corrigir. | confirmada | Investigado no navegador (T-098): a camada HTML do tiro já ficava por cima do canvas da sombra. O tiro "sumia" porque o desenho antigo era uma linha fina marrom-escura (#92400e) sobre o chão escuro. A pixel art clara da T-095 resolve, e o E2E garante que o tiro continua visível e por cima até parar. |
| ASM-147 | O som de acerto é só para quem atirou, só para projéteis, feito com Web Audio como os sons de aviso (sem arquivo de áudio). | aberta | — |
| ASM-148 | O tremor e os cantos vermelhos valem para qualquer perda de vida (tiro, dash, C4, mina), inclusive o golpe que mata, e duram ~400 ms, o mesmo tremor da explosão. | aberta | — |
| ASM-149 | A arte do tiro e do dash é PNG em pixel art desenhado na camada HTML que já existe (imagem pixelada), não no PixiJS. | aberta | — |
| ASM-151 | "Mais imponente" (pedido depois dos prints) = raio de 1 célula de altura com halo, um relâmpago por célula do caminho e faíscas maiores, tudo em 300 ms. Depois: sem o estouro quadrado no boneco, com o semicírculo na frente. A cauda ondulando, transparente e com ponta em cone foi testada e o usuário pediu de volta a cauda lisa e opaca (2026-11-29). | confirmada | Usuário aprovou a animação com o semicírculo e a cauda lisa e opaca. |
| ASM-153 | "Aumente o dash 8 unidades" = distância de 8 células nos mesmos 180 ms (escolha do usuário entre 3 opções); depois o usuário pediu 5 células. "Diminua na diagonal" = a diagonal cobre a mesma distância da reta: round(5 / √2) = 4 passos. | confirmada | Usuário escolheu "8 células, mesmos 180 ms" em 2026-11-29. |
| ASM-161 | Pistola com 450 ms entre balas (antes 150 ms), pedido do usuário; a recarga (R, 600 ms) não muda. | confirmada | Pedido do usuário em 2026-11-29. |
| ASM-152 | "O cooldown do Arco dá para uns 600 ms": o intervalo entre tiros vai a 600 ms e a volta automática da flecha também (antes 300 ms), para a flecha não aparecer na barra antes de poder ser usada. | aberta | — |
| ASM-150 | "Efeito visual" do dash é um campo da arma (`dashEffect`), por enquanto com um só valor (`raio`). | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-060 | Velocidade/duração do dash e valores iniciais do tiro e da Espada. | respondida | Dash com duração real; valores recomendados (ver ASM-141, ASM-143, ASM-144). |
