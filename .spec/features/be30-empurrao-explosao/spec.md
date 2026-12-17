# Spec: Empurrão da explosão de verdade

> feature: be30-empurrao-explosao
> status: pronta

<!-- Ajuste direto de 2026-12-12: além do C4, o disparo da Shotgun empurra 1 bloco quem ele acerta (uma vez por disparo), com a mesma regra de empurrão. -->

## Contexto

Hoje, quando o C4 explode perto de alguém que sobrevive, o boneco é jogado 3
células para longe **de uma vez** (no mesmo instante), e na tela parece que
ele foi teleportado. O pedido é que o impacto **mova** o boneco de verdade,
célula a célula ao longo do tempo, como no dash. A diferença é que o empurrão
não tem animação de dash e o jogador não controla o boneco enquanto ele
voa.

## Histórias

### US-100 — Ser arremessado pela explosão, não teleportado

Como jogador atingido pela explosão do C4, quero ver meu boneco ser
arremessado pelo caminho até onde ele para, para que o impacto pareça físico
e eu entenda para onde fui jogado.

#### AC-310 — O empurrão anda célula a célula ao longo do tempo

- **Dado** um inimigo a 2 blocos de um C4, com caminho livre atrás dele
- **Quando** o C4 explode
- **Então** no instante da explosão ele ainda está onde estava; depois ele anda 1 célula a cada 60 ms para longe do C4, passando por cada célula do caminho, e chega a 3 células de onde estava em 180 ms

#### AC-311 — Sem controle enquanto é empurrado

- **Dado** um jogador sendo empurrado pela explosão
- **Quando** ele tenta andar ou atacar (inclusive dar dash) antes de o empurrão acabar
- **Então** o boneco não anda nem ataca, e o empurrão segue igual; quando o empurrão acaba, ele volta a andar e atacar normalmente

#### AC-312 — O empurrão para em parede ou em outro jogador

- **Dado** um jogador empurrado com uma parede a 1 célula atrás dele
- **Quando** o empurrão começa
- **Então** ele anda só 1 célula, para encostado na parede, e o empurrão acaba ali (ele volta a ter controle)

#### AC-313 — O empurrão não tem a animação do dash

- **Dado** um jogador sendo empurrado pela explosão
- **Quando** ele anda as células do empurrão
- **Então** o contador de dashes dele (o que faz a tela desenhar o raio e esticar o boneco) não muda e o ponto de partida do raio do dash não é atualizado

#### AC-314 — Explosão no meio de um dash corta o dash e empurra

- **Dado** um jogador no meio de um dash de Espada
- **Quando** um C4 explode perto dele e ele sobrevive
- **Então** o dash acaba na hora e ele é levado pelo empurrão para longe do C4

#### AC-315 — Quem está atrás não trava quem vem na frente

- **Dado** dois inimigos alinhados com o C4 (a 1 e a 2 blocos), com caminho livre
- **Quando** o C4 explode
- **Então** os dois são empurrados as 3 células inteiras, um atrás do outro, sem que o de trás bloqueie o da frente

## Fora de escopo

- A mina terrestre: ela mata quem está no raio e não empurra ninguém. Continua assim.
- O dash e o empurrão de 1 célula do dash da Espada (`dashKnockback`) continuam como estão.
- Som ou efeito visual novo para o empurrão.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-210 | "Bomba" no pedido é o C4: é a única explosão que empurra (a mina mata) | confirmada | Interpretação registrada (ordem direta do usuário em 2026-11-29); só o C4 tem empurrão no código |
| ASM-211 | O empurrão continua com 3 células e anda 1 célula a cada 60 ms (180 ms no total), o mesmo ritmo do dash padrão (2 células em 120 ms) | confirmada | Interpretação registrada em 2026-11-29: "lógica similar ao dash" |
| ASM-212 | "Não vai conseguir controlar" vale para andar e para atacar (o mesmo que acontece durante o dash), só enquanto o empurrão dura | confirmada | Interpretação registrada em 2026-11-29, igual à regra do dash |
| ASM-213 | O primeiro passo acontece 60 ms depois da explosão, como o primeiro passo do dash | confirmada | Interpretação registrada em 2026-11-29 |

## Perguntas em aberto

Nenhuma.
