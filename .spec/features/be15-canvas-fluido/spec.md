# Spec: Caverna em canvas, movimento liso e rosto que segue a mira

> feature: be15-canvas-fluido
> status: rascunho

<!--
  Como ler este arquivo (o formato é verificado por `onp-spec audit`):
  - US-xxx = história de usuário · AC-xxx = critério de aceite
    ASM-xxx = suposição · Q-xxx = pergunta em aberto
    São códigos de rastreio: ligam a especificação às tarefas e aos testes.
-->

## Contexto

Mesmo depois da be13 (câmera contínua, blocos memorizados), o dono jogou e o
jogo continua travando: andando rápido o boneco "teletransporta" e pisca, e no
online (via Hamachi) o boneco do outro jogador anda aos pulos. O pedido é um
jogo **liso, a 60 quadros por segundo, que não trave em nenhum computador**.

**Causas encontradas no código (development em 0f5f3d1).**

1. **Segurar a tecla anda só 1 bloco.** `page.tsx` passa `onOpenShop: () =>
   setShopOpen(true)` — uma função nova a cada redesenho. O efeito do teclado
   (`useMoveKeys`) depende dela, então a cada view do servidor ele é desfeito e
   refeito e **esquece as teclas seguradas**. Só a primeira pressão anda.
2. **Cada bloco é um SVG.** A janela (315 blocos) e a memória (até ~2.600) são
   milhares de elementos `<svg>` com 5 a 20 retângulos. A cada view nova o React
   ainda percorre todos eles (mesmo memorizados) e o navegador recompõe a
   camada da câmera. Em PC fraco isso derruba os quadros.
3. **O deslize depende do tempo de chegada da view.** A câmera e os outros
   jogadores usam uma transição CSS de 100 ms disparada quando a view chega.
   Pela rede, as views chegam irregulares (Hamachi: 30–120 ms de variação):
   uma chega cedo e corta o deslize, outra chega tarde e o boneco fica parado
   — o resultado são pulos.
4. **A sombra é um desfoque SVG** recalculado a cada passo.

**Solução.** O terreno (memória, janela e sombra) passa a ser desenhado num
único `<canvas>`, com a arte de cada bloco guardada em uma imagem do mapa
inteiro (100 × 60 células) e atualizada só nas células que mudam. Um laço de
quadros (`requestAnimationFrame`, na taxa do monitor — 60 Hz ou mais) move a
câmera e os bonecos com **velocidade constante** em direção à última posição
que o servidor mandou, sem depender da hora em que a view chegou. Bonecos,
projéteis, C4 e destroços continuam sendo os desenhos de hoje, numa camada
por cima, movidos a cada quadro por `transform` (sem React).

**Pedido junto: o rosto segue o mouse.** O rosto do boneco olha para onde a
mira aponta, mesmo andando para o outro lado ("andar de costas"), e os outros
jogadores veem para onde ele está mirando.

**Regra dura do dono: nenhuma mecânica muda.** As regras de `app/game`
(passo a cada 100 ms com tolerância de 20 ms, golpe automático ao andar contra
a parede, vida das paredes, alcance, projéteis, loja, C4), os intervalos e a
autoridade do servidor continuam exatamente como estão. A direção em que o
boneco **anda** (`facing`, usada pelo golpe automático e pela quebra) continua
vindo só do movimento; a mira só muda o desenho do rosto.

Esta feature revê testes de critérios antigos que olhavam o SVG de cada bloco
(arte em be09, rachaduras em be11, bandeira em be14, deslize em be13): a arte
passa a ser conferida na lista de retângulos que o canvas pinta, e o deslize na
posição da câmera quadro a quadro.

## Histórias

### US-047 — Caverna desenhada sem travar

Como jogador, quero que a caverna seja desenhada leve, para que o jogo rode
liso mesmo num computador fraco e depois de explorar muito.

#### AC-152 — A caverna inteira é um único desenho, não milhares de blocos

- **Dado** um jogador que já explorou mais de 400 células
- **Quando** a caverna está na tela
- **Então** o terreno (chão, paredes, rocha, bandeiras e sombra) é desenhado num único `<canvas>`
- **E** não há nenhum SVG de bloco na página (nenhum `[data-tile]`)

#### AC-153 — Cada bloco continua com a mesma arte de antes

- **Dado** uma célula de chão, parede ou rocha em qualquer posição do mapa
- **Quando** ela é pintada no canvas
- **Então** ela tem os mesmos retângulos e cores do desenho de antes: pedrinhas e pontinhos do chão, tom e juntas da parede, borda clara, face da frente, sombra da parede no chão, rachaduras e bandeira do time

#### AC-154 — Só as células que mudam são pintadas de novo

- **Dado** a caverna já desenhada
- **Quando** chega uma view em que só uma parede quebrou
- **Então** só essa célula e as vizinhas de cima e de baixo (cujas bordas dependem dela) são pintadas de novo
- **E** dar um passo sem nada novo na tela não pinta nenhuma célula (só a câmera anda)

#### AC-155 — A grade da caverna continua legível para leitores de tela e testes

- **Dado** a caverna desenhada em canvas
- **Quando** a view chega
- **Então** a grade da janela (`role="grid"`, 21 × 15) continua na página, sem desenho, com o tipo, a posição e a visibilidade de cada célula

#### AC-156 — Andando, o jogo mantém 60 quadros por segundo

- **Dado** um jogador andando pela caverna, segurando a tecla por 2 segundos, com mais de 400 células exploradas
- **Quando** os quadros da tela são medidos
- **Então** o intervalo mediano entre quadros fica abaixo de 20 ms (60 Hz)
- **E** nenhum quadro demora mais de 50 ms

### US-048 — Movimento liso, inclusive no online

Como jogador, quero que o meu boneco e o dos outros deslizem contínuos de uma
célula para a outra, para que o jogo não pareça teletransportar nem piscar,
mesmo com a internet oscilando.

#### AC-157 — Segurar a tecla anda várias células seguidas

- **Dado** um jogador com 8 células livres à frente
- **Quando** ele segura a tecla dessa direção por 1 segundo enquanto views chegam do servidor
- **Então** o boneco anda pelo menos 8 células (o ritmo do servidor, 10 por segundo)
- **E** a tecla continua segurada mesmo quando a tela é redesenhada

#### AC-158 — A câmera anda em velocidade constante, sem voltar nem pular

- **Dado** um jogador segurando uma direção, com as views chegando em intervalos irregulares (de 60 a 160 ms)
- **Quando** a posição da câmera é medida a cada quadro
- **Então** ela nunca volta para trás
- **E** de um quadro para o outro ela nunca avança mais que meia célula

#### AC-159 — O outro jogador desliza suave mesmo com a rede oscilando

- **Dado** um outro jogador andando, com as views dele chegando em intervalos irregulares (de 60 a 160 ms)
- **Quando** a posição do boneco dele é medida a cada quadro
- **Então** ele nunca volta para trás nem avança mais que meia célula de um quadro para o outro
- **E** ele chega na última célula que o servidor mandou em no máximo 150 ms depois de parar

#### AC-160 — O boneco não pisca

- **Dado** um jogador vendo o próprio boneco e o de outro jogador
- **Quando** os dois andam várias células
- **Então** o desenho de cada boneco é sempre o mesmo elemento na página (não é apagado e criado de novo)

#### AC-161 — Reaparecer longe vai direto, sem atravessar o mapa

- **Dado** um jogador (ou outro jogador visível) na caverna
- **Quando** a posição dele salta mais de uma célula de uma vez (trocou de time, reapareceu, entrou na visão)
- **Então** a câmera ou o boneco vai direto para a nova posição, sem deslizar

### US-049 — O rosto segue a mira

Como jogador, quero que o rosto do meu boneco olhe para onde o mouse aponta,
mesmo andando para o outro lado, para que eu e os outros saibamos para onde
cada um está mirando.

#### AC-162 — O rosto olha para a mira, mesmo andando de costas

- **Dado** um jogador andando para a esquerda
- **Quando** ele aponta o mouse para a direita
- **Então** o rosto, a faixa e o braço da arma do boneco ficam virados para a direita
- **E** as pernas continuam com a animação de andar (anda "de costas")
- **E** vale para as quatro direções (a direção do rosto é a mais próxima do ângulo da mira)

#### AC-163 — Os outros veem para onde eu miro

- **Dado** dois jogadores que se veem
- **Quando** um deles mexe a mira
- **Então** o boneco dele, na tela do outro, vira o rosto para a direção da mira

#### AC-164 — Mirar não muda nenhuma mecânica

- **Dado** um jogador de frente para uma parede, com o soco
- **Quando** ele aponta a mira para o lado oposto e anda contra a parede
- **Então** ele continua batendo na parede à frente do passo, como antes
- **E** a direção do passo (`facing`) não muda por causa da mira

### US-050 — Rede leve

Como jogador no online, quero que mexer o mouse não encha a rede, para que os
passos e golpes cheguem sem atraso.

#### AC-165 — A mira é enviada no máximo 20 vezes por segundo

- **Dado** um jogador na caverna
- **Quando** ele mexe o mouse 100 vezes em 1 segundo
- **Então** o navegador manda no máximo 20 mensagens de mira ao servidor nesse segundo
- **E** a última mira sempre chega (o ângulo final é enviado)

#### AC-166 — Mira repetida não gera tráfego

- **Dado** um jogador cuja mira está em um ângulo
- **Quando** chega do navegador uma mira que muda menos de 1 grau
- **Então** o servidor não manda view nova para ninguém

## Fora de escopo

- Mudar qualquer regra, tempo ou interação do jogo (passo, golpe, quebra, vida
  das paredes, projéteis, loja, C4, visão do servidor).
- Previsão do próprio passo no navegador (andar antes do servidor responder):
  o passo continua esperando o servidor; o deslize contínuo esconde a espera.
- Desenhar bonecos e projéteis no canvas (continuam os desenhos SVG de hoje,
  que são poucos e não pesam).
- WebGL.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-089 | A grade sem desenho da janela (315 divs vazias, atualizadas por view) custa pouco o bastante para ficar na página | aberta | — |
| ASM-090 | Sem previsão do passo, o atraso do Hamachi no próprio passo (50–120 ms) fica aceitável com o deslize em velocidade constante | confirmada | o dono escolheu esperar o servidor (sem previsão do passo) |
| ASM-091 | A velocidade do deslize é a do passo do servidor (1 célula a cada 100 ms) e, se ficar mais de 1 célula atrás, acelera até alcançar | aberta | — |
| ASM-092 | Com a sombra ligada, a camada de luz é pintada em baixa resolução (1 pixel por célula) e ampliada com suavização, o que dá a borda suave sem desfoque | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-047 | O rosto segue a mira também quando o jogador só usa o teclado? | respondida | Sim: sem mouse, a mira acompanha a direção do passo (como hoje), então o rosto também. |
