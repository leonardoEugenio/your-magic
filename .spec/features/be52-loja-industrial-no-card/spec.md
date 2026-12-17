# Spec: Preços da loja e da construção, o industrial no card da loja e a C4 contra o muro

> feature: be52-loja-industrial-no-card
> status: pronta

## Contexto

Ajuste de preços pedido pelo usuário: a Espada e o Machado deixam de custar material industrial (a Espada
sobe para 12 de matéria), o Muro passa a custar 5 e o Portão 10, e 1 C4 colada derruba um muro só (os outros muros em volta levam metade). E o card de cada item na grade da loja,
que só mostrava a matéria, passa a mostrar também quanto de material industrial o item pede.

## Histórias

### US-166 — Espada e Machado sem material industrial

Como jogador, quero comprar a Espada e o Machado só com matéria, para ter uma arma de perto antes de achar
minério industrial.

#### AC-504 — Espada e Machado saem só com matéria

- **Dado** um jogador na loja com matéria de sobra e nenhum material industrial
- **Quando** ele compra a Espada ou o Machado
- **Então** a compra sai, gasta só a matéria do preço e o material industrial continua em 0

#### AC-505 — A Espada custa 25 de matéria

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): a Espada custa 25 (era 40 no código). -->

- **Dado** um jogador na loja com 24 de matéria
- **Quando** ele tenta comprar a Espada
- **Então** a compra é recusada por falta de matéria; com 25 ela sai e a matéria vai a 0

### US-167 — O card da loja mostra o material industrial

Como jogador, quero ver no card do item quanto de material industrial ele pede, para saber o preço inteiro
sem abrir os detalhes.

#### AC-506 — O card mostra a matéria e o industrial

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): valores de hoje da Pistola. -->

- **Dado** a grade da loja aberta
- **Quando** o jogador olha o card da Pistola (100 de matéria e 10 de industrial)
- **Então** o card mostra o 100 com o ícone de matéria e o 10 com o ícone de industrial; o card da Espada
  (sem industrial) mostra só a matéria

### US-168 — Muro e Portão mais caros

Como jogador, quero que muro e portão custem mais, para a base não ficar fechada de graça.

#### AC-507 — O Muro custa 5 e o Portão 10

- **Dado** o armazém do time com 4 de matéria (muro) ou 9 (portão)
- **Quando** o jogador tenta construir a peça na base
- **Então** a construção é recusada por falta de matéria; com 5 (muro) ou 10 (portão) ela sai e o armazém
  fica com 0; o card da construção mostra 5 no Muro e 10 no Portão

### US-169 — 1 C4 colada derruba um muro

Como atacante, quero derrubar um muro com uma C4 só, para abrir caminho sem gastar duas — mas sem que uma
C4 limpe vários muros de uma vez.

#### AC-508 — 1 C4 derruba um muro só; os outros muros em volta levam metade

- **Dado** dois muros inimigos colados a 1 C4 do jogador (um de lado, outro na diagonal), um portão colado e
  um muro a 2 blocos
- **Quando** o jogador explode a C4
- **Então** só o muro de lado cai de primeira; o da diagonal leva metade do que derrubou o primeiro (100) e
  fica de pé, rachado; o portão leva 100 e fica de pé; o muro a 2 blocos também fica de pé

## Fora de escopo

- O preço das outras armas, das munições e das outras construções.
- O AC-481 do be48 deixa de valer para a Espada e o Machado (só Pistola, Shotgun e Sniper custam industrial).

## Suposições

<!-- Valores de hoje (ajuste direto de 2026-12-12, economia de ataque): o Machado custa 40 de matéria. -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-357 | O Machado continua com 12 de matéria (o pedido só tirou o industrial dele). | confirmada | O usuário só pediu o preço novo da Espada. |
| ASM-359 | Com mais de um muro colado, cai o mais perto (de lado antes da diagonal); empatados, o primeiro da varredura da área. | confirmada | O usuário confirmou: o mais perto cai; empate pela ordem da varredura. |
| ASM-358 | Vender a Espada ou o Machado devolve metade da matéria e nada de industrial (regra da venda, sem mudança). | confirmada | Segue a regra do be45, que já calcula pela tabela. |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-068 | Dobrar o dano da C4 vale para todas as construções ou só para o muro? | respondida | Só o muro: porta, portão, torreta e parede da casa continuam com o dano de antes (resposta do usuário). |
