# Spec: C4 quebra a casa e recarga com material industrial

> feature: be32-c4-quebra-casa-recarga
> status: pronta

## Contexto

Desde o be31 cabem no máximo 2 C4 na mesma célula, mas a vida das
construções foi pensada para 3 C4 empilhados (muro 300, parede da casa 450,
porta 300; cada C4 colado tira 100). Na prática, a casa do spawn e as
construções do time não caem com uma explosão de C4. A vida passa a ser
contada em C4: muro, portão e porta caem com 2; a parede da casa, com 3.

Junto, o C4 fica mais caro: a recarga (R) passa a custar 20 de matéria mais
5 de material industrial, e a loja cobra o mesmo.

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): o C4 e a recarga custam hoje 40 de matéria + 5 industrial. -->

## Histórias

### US-104 — C4 derruba construções e a casa do spawn

Como atacante, quero derrubar as construções e a casa inimiga com C4, para
que dê para invadir a base e pegar a bandeira.

#### AC-323 — 2 C4 juntos derrubam um muro

- **Dado** um muro inimigo colado a uma célula com 2 C4 do jogador
- **Quando** o jogador explode os C4
- **Então** o muro cai

#### AC-324 — 2 C4 juntos derrubam a porta da casa

- **Dado** a porta da casa inimiga colada a uma célula com 2 C4 do jogador
- **Quando** o jogador explode os C4
- **Então** a porta cai

#### AC-325 — A parede da casa aguenta 2 C4 e cai no terceiro

- **Dado** uma parede da casa inimiga colada a uma célula com 2 C4 do jogador
- **Quando** o jogador explode os 2 C4, planta mais 1 no mesmo lugar e explode de novo
- **Então** a parede continua de pé depois dos 2 primeiros e cai com o terceiro

#### AC-326 — 1 C4 sozinho não derruba a porta

- **Dado** uma porta inimiga colada a uma célula com 1 C4 do jogador
- **Quando** o jogador explode o C4
- **Então** a porta continua de pé, rachada (be52: o muro passou a cair com 1 C4, ver AC-508)

### US-105 — Recarga e compra do C4 custam matéria e material industrial

Como dono do jogo, quero que o C4 custe 40 de matéria mais 5 de material
industrial, tanto na loja quanto na recarga, para que ele não seja spammado.

#### AC-327 — A loja vende o C4 por 40 de matéria mais 5 industrial

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): o C4 e a recarga custam 40 + 5 industrial (era 60 + 10 no código). -->

- **Dado** um jogador com 40 de matéria e 5 de material industrial
- **Quando** ele compra o C4 na loja
- **Então** recebe o C4 e fica com 0 de matéria e 0 de material industrial; com 4 de industrial, a compra é recusada

#### AC-328 — Recarregar o C4 custa 40 de matéria mais 5 industrial

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): o C4 e a recarga custam 40 + 5 industrial (era 60 + 10 no código). -->

- **Dado** um jogador com o C4 sem carga, 40 de matéria e 5 de material industrial
- **Quando** ele aperta R
- **Então** o C4 enche e ele fica com 0 de matéria e 0 de material industrial

#### AC-329 — Sem material industrial, a recarga do C4 é recusada

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): a recarga custa 40 + 5 industrial. -->

<!-- Alterado pelo commit f1537be (baú da base e três munições): o aviso passou de "Sem material industrial para munição" para "Sem material industrial para a recarga". -->

- **Dado** um jogador com o C4 sem carga, 40 de matéria e 4 de material industrial
- **Quando** ele aperta R
- **Então** o C4 continua vazio, nada é cobrado e ele recebe o aviso "Sem material industrial para a recarga"

#### AC-330 — A tela mostra o custo da recarga com o material industrial

- **Dado** um jogador com o C4 na mão
- **Quando** o servidor monta a tela dele
- **Então** a munição mostra o custo da recarga: 20 de matéria e 5 de material industrial

## Fora de escopo

- Mudar o dano do C4 em jogadores ou na pedra da caverna.
- Mudar o limite de 2 C4 por célula (be31).
- Escada da casa (continua com 300 de vida, 3 C4).
- Custo da recarga das outras armas (continuam só com matéria).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-218 | "2 C4 quebram uma parede" vale para o muro e o portão construídos (vida 200); "a porta aguenta só 2" quer dizer que a porta cai com 2 C4 (vida 200); "da base 3" é a parede da casa (vida 300). | confirmada | Interpretação direta do pedido, registrada para revisão (o dono prefere ação a pergunta em ajustes curtos). |
| ASM-219 | O preço da loja passa a ser 20 de matéria + 5 de material industrial (antes era só 20 de matéria). | confirmada | "o preço na loja igual" ao da recarga. |

## Perguntas em aberto

Nenhuma.
