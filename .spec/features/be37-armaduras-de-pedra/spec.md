# Spec: Armaduras de pedra (leve, média e pesada)

> feature: be37-armaduras-de-pedra
> status: rascunho

## Contexto

O inventário (Tab) já tem um espaço de armadura e a loja já tem a aba "Armaduras", mas nenhuma armadura existe
(`armor?: boolean` em `app/types/weapon.ts` só reserva o lugar). O usuário pediu o sistema de armaduras com sete
parâmetros e as três primeiras armaduras, simples, feitas de pedra (no futuro virão armaduras mais fortes):

<!-- Tabela da época da be37. Valores de hoje: custo 25 / 60 / 120 + 10 industrial; absorção 10% / 20% / 30%; velocidade 0 / −5% / −15% (balanceamento geral e ajuste direto de 2026-12-12). A fonte é app/game/armor-catalog.ts. -->

| Parâmetro | Leve | Média | Pesada |
|---|---|---|---|
| Custo (matéria) | 10 | 20 | 30 |
| Absorção de dano | 5% | 10% | 20% |
| Vida extra | 0 | 0 | 0 |
| Velocidade | 0 | −2% | −5% |
| Resistência a empurrão | 0 | 0 | 0 |
| Resistência a projéteis | 0 | 0 | 0 |
| Resistência a explosões | 0 | 0 | 0 |
| Durabilidade | — | — | — |

Comprada, a armadura vai direto para o espaço de armadura do Tab e muda o corpo do boneco (skin de pedra, uma por
peso), com ícone próprio feito na skill `pixel-art`.

Os sete parâmetros valem no motor mesmo quando estão em 0 nas armaduras de pedra: as próximas armaduras só vão
mudar números no catálogo. Os testes dos parâmetros zerados usam uma armadura de teste.

## Histórias

### US-118 — Comprar uma armadura e vê-la vestida no Tab

Como jogador, quero comprar uma armadura de pedra na loja e vê-la no espaço de armadura do inventário, para
me proteger sem ocupar a barra de armas.

#### AC-353 — A loja vende as três armaduras de pedra com os números da tabela

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): leve 25 (era 35), média 60 (era 80) e pesada 120 (era 140), com −15% de velocidade (era −12%). -->

- **Dado** o catálogo da loja
- **Quando** se olha a categoria "armadura"
- **Então** estão lá a Armadura de Pedra Leve (25 de matéria, absorve 10%), a Média (60, absorve 20%, −5% de velocidade) e a Pesada (120 + 10 industrial, absorve 30%, −15% de velocidade), todas com vida extra, resistências a empurrão, projéteis e explosões em 0 e sem durabilidade, e cada uma com uma descrição que diz esses números

#### AC-354 — Comprar armadura sem nenhuma vestida põe ela no espaço de armadura

- **Dado** um jogador com saldo e o espaço de armadura vazio
- **Quando** ele compra uma armadura
- **Então** a armadura fica no espaço de armadura (não na barra nem na mochila), o preço sai do saldo, o item da mão não muda e a moeda toca para ele

#### AC-355 — Comprar armadura já vestindo outra troca as duas

- **Dado** um jogador vestindo uma armadura
- **Quando** ele compra outra armadura
- **Então** a nova fica no espaço de armadura e a antiga vai para o primeiro espaço vazio da mochila; com a mochila cheia, a compra é recusada como "sem espaço" e nada é cobrado

### US-119 — A armadura protege de verdade

Como jogador, quero que a armadura vestida mude o dano que levo, minha velocidade e o resto dos parâmetros, para
que valha o que paguei e eu sinta o peso dela.

#### AC-356 — Absorção de dano tira a porcentagem de todo dano

- **Dado** um jogador vestindo a Armadura de Pedra Pesada (absorve 20%)
- **Quando** ele leva um golpe, um tiro ou uma explosão
- **Então** perde 20% a menos de vida (um tiro de pistola de 25 tira 20); sem armadura, ou com ela só na mochila, perde o dano inteiro

#### AC-357 — A velocidade da armadura muda o passo, no servidor e na previsão da tela

- **Dado** um jogador vestindo a Armadura de Pedra Média (−2%) ou a Pesada (−5%)
- **Quando** ele anda
- **Então** cada passo anda 98% ou 95% do passo normal, somando com a lentidão da mira; a tela prevê o passo com a mesma conta (sem puxão de volta); a Leve (0) anda igual a quem não veste nada

#### AC-358 — Resistências a projéteis, explosões e empurrão valem só para o seu tipo

- **Dado** um jogador vestindo uma armadura com resistência a projéteis, a explosões e a empurrão
- **Quando** ele leva um tiro, uma explosão (C4 ou mina) ou um empurrão (C4 ou dash da espada)
- **Então** o tiro perde a resistência a projéteis, a explosão perde a resistência a explosões (as duas multiplicam com a absorção; um golpe corpo a corpo só tem a absorção), e o empurrão anda a resistência a empurrão a menos de células (100% não empurra)

#### AC-359 — Vida extra aumenta a vida máxima sem curar
<!-- Alterado por be54-saque-lapide: morrer leva a armadura para a lápide (era "renascer vestindo volta com a vida máxima nova") -->

- **Dado** um jogador e uma armadura com vida extra
- **Quando** ele veste, tira ou morre com ela
- **Então** a vida máxima passa a 100 + a vida extra (a tela mostra esse máximo); vestir não cura, tirar corta a vida ao máximo de 100, e morrer manda a armadura para a lápide: ele renasce sem ela, com 100 de vida

#### AC-360 — Durabilidade gasta com o dano absorvido e quebra a armadura

- **Dado** um jogador vestindo uma armadura com durabilidade
- **Quando** ele leva dano
- **Então** a durabilidade cai o tanto de dano que a armadura segurou; zerou, a armadura quebra e o espaço de armadura fica vazio; as armaduras de pedra, sem durabilidade, nunca quebram

#### AC-361 — A armadura vai para a lápide depois de morrer
<!-- Alterado por be54-saque-lapide: a armadura não continua vestida (era "continua no espaço de armadura") -->

- **Dado** um jogador vestindo uma armadura
- **Quando** ele morre e renasce
- **Então** a armadura sai do espaço de armadura e fica na lápide, como as armas da barra e da mochila

### US-120 — Ver a armadura no boneco

Como jogador, quero que a armadura de pedra apareça no corpo do boneco, meu e dos outros, para saber de longe
quem está protegido e com qual peso.

#### AC-362 — Vestir muda o corpo do boneco no jogo e no Tab

- **Dado** um jogador vestindo a armadura Leve, Média ou Pesada
- **Quando** o jogo desenha o boneco dele (para ele e para quem o vê) e o retrato no Tab
- **Então** o corpo vem da folha de pedra daquele peso e do time dele (com os mesmos quadros de parado e andar nas quatro direções do aventureiro); sem armadura vestida (mesmo com uma na mochila), o corpo é o aventureiro de sempre

#### AC-363 — Cada armadura tem seu ícone na loja e no inventário

- **Dado** a folha de itens
- **Quando** a loja ou o inventário mostram uma armadura de pedra
- **Então** aparece o ícone daquele peso (`armadura-leve`, `armadura-media` ou `armadura-pesada`), diferente da marca do espaço vazio

## Fora de escopo

- Armaduras mais fortes (ferro, mágicas) e armaduras geradas pela IA.
- Mudar os números das armaduras durante a partida, ou consertar armadura.
- Som de vestir, de bater na armadura ou de ela quebrar.
- Mostrar a durabilidade restante na tela (nenhuma armadura de pedra tem durabilidade).
- Animação de golpe/dash própria para cada armadura (o boneco usa as mesmas poses).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-242 | Velocidade e resistências são porcentagens: −2% = anda 98% do normal. O dano final é dano × (1 − resistência do tipo) × (1 − absorção) | aberta | — |
| ASM-243 | Comprar armadura já vestindo outra: a nova veste e a antiga vai para a mochila; mochila cheia recusa sem cobrar | aberta | — |
| ASM-244 | As três de pedra não têm durabilidade (não quebram). Durabilidade, quando existir, é quanto dano a armadura segura antes de quebrar | aberta | — |
| ASM-245 | Vida extra não cura ao vestir e tirar corta a vida ao máximo de 100 (assim trocar armadura não vira cura) | aberta | — |
| ASM-246 | Morrer não tira a armadura (as armas também ficam) | aberta | — |
| ASM-247 | Nomes na loja: "Armadura de Pedra Leve", "… Média", "… Pesada"; ids `armadura-leve`, `armadura-media`, `armadura-pesada` | aberta | — |
| ASM-248 | Tipos de dano: tiros (bala, flecha, chumbo) são projétil; C4 e mina são explosão; o resto (soco, armas corpo a corpo, dash, giro) só tem absorção | aberta | — |
| ASM-249 | Empurrão resistido: células × (1 − resistência), arredondado para o inteiro mais perto | aberta | — |
| ASM-250 | A skin de pedra cobre o tronco, os braços e as pernas com placas de pedra cinza (rampa nova, mais clara que a pedra roxa da caverna para não sumir no chão); a bandana e uma faixa no peito continuam na cor do time | aberta | — |

## Perguntas em aberto

Nenhuma.
