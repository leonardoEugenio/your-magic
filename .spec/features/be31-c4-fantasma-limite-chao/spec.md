# Spec: C4 fantasma e limite de itens no chão

> feature: be31-c4-fantasma-limite-chao
> status: pronta

## Contexto

Bug: com 2 C4 plantados na mesma célula, depois de explodir, um dos C4 fica
na tela piscando para sempre (no servidor ele já sumiu). A tela desenhava
cada C4 com uma chave que só dizia a célula na janela, então dois C4 na mesma
célula tinham a mesma chave e, quando a lista mudava (andar, explodir), o
React perdia um deles e o desenho ficava órfão.

Junto, o servidor passa a ter um limite de 20 itens no chão por partida, para
ninguém encher o mapa de C4. Construções não entram nessa conta.

## Histórias

### US-101 — C4 que explodiu some da tela

Como jogador que empilhou C4 na mesma célula, quero que todos sumam da tela
quando explodirem, para que eu não veja bomba que não existe mais.

#### AC-316 — Dois C4 na mesma célula viram um desenho só

- **Dado** dois C4 plantados na mesma célula, à vista do jogador
- **Quando** o servidor monta a tela do jogador
- **Então** a tela recebe essa célula uma vez só na lista de C4 (um desenho por célula)

#### AC-317 — Depois de explodir, nenhum C4 fantasma fica piscando

- **Dado** uma tela que desenhou C4 repetidos na mesma célula e outro C4 em outra célula
- **Quando** o jogador anda (a janela muda de lugar) e a célula empilhada explode
- **Então** só o C4 que sobrou continua desenhado; nenhum desenho de C4 fica na célula que explodiu

### US-102 — Limite de itens no chão

Como dono do jogo, quero que a partida tenha no máximo 20 itens no chão, para
que o mapa não fique lotado de C4 e o servidor não pese.

#### AC-318 — Com 20 itens no chão, não dá para plantar mais

- **Dado** uma partida com 20 C4 plantados (de qualquer jogador)
- **Quando** um jogador tenta plantar mais um C4
- **Então** o C4 não é plantado, a carga dele não é gasta e ele recebe o aviso "Limite de 20 itens no chão"

#### AC-319 — Construções não contam no limite

- **Dado** uma partida com 19 C4 plantados e várias construções no mapa
- **Quando** um jogador planta um C4
- **Então** o C4 é plantado (vira o 20º item no chão)

#### AC-320 — Explodir libera espaço no chão

- **Dado** uma partida com 20 C4 plantados, alguns de um jogador
- **Quando** esse jogador explode os C4 dele e alguém tenta plantar
- **Então** o C4 novo é plantado

### US-103 — No máximo 2 C4 empilhados

Como jogador, quero que só 2 C4 somem a explosão na mesma célula, para que
ninguém empilhe um monte de C4 num lugar só e faça uma explosão gigante.

#### AC-321 — O terceiro C4 na mesma célula é recusado

- **Dado** uma célula com 2 C4 plantados
- **Quando** um jogador tenta plantar mais um C4 em cima deles
- **Então** o C4 não é plantado, a carga dele não é gasta e ele recebe o aviso "Só cabem 2 C4 no mesmo lugar."

#### AC-322 — Depois de explodir os 2, dá para plantar de novo na célula

- **Dado** uma célula com 2 C4 do jogador
- **Quando** ele explode os dois e planta outro C4 na mesma célula
- **Então** o C4 novo é plantado, e dá para plantar o segundo por cima também

## Fora de escopo

- Limite por jogador (o limite é da partida inteira).
- Minas terrestres do mapa e construções: não contam como itens no chão.
- Mostrar na tela quantos itens há no chão.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-214 | "Itens no chão" são os C4 plantados — o único item que o jogador põe no chão hoje. Minas do mapa e construções não contam. | aberta | — |
| ASM-215 | O limite de 20 vale para a partida inteira (todos os jogadores somados), não por jogador. | aberta | — |
| ASM-217 | O limite de 2 C4 por célula conta C4 de qualquer jogador (um inimigo não pode pôr o 3º em cima dos seus). | aberta | — |
| ASM-216 | Com o chão cheio, plantar é recusado sem gastar carga nem o intervalo da arma, e o jogador recebe um aviso (toast) "Limite de 20 itens no chão". | aberta | — |

## Perguntas em aberto

Nenhuma.
