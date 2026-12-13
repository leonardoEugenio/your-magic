# Spec: Custo industrial das armas e dispersão da pistola e da sniper

> feature: be48-custo-industrial-e-dispersao
> status: rascunho

## Contexto

Balanço de armas pedido pelo usuário: as armas da loja (menos o Arco) passam a custar também 5 de material
industrial, e a Pistola e a Sniper deixam de acertar sempre o centro da mira: andando, o tiro sai espalhado
(a Sniper espalha mais, a Pistola um pouco menos); parado, sai reto.

## Histórias

### US-157 — Armas custam material industrial

Como jogador, quero que as armas fortes custem material industrial, para que o minério industrial valha a pena e as armas não saiam de graça no começo.

#### AC-481 — Pistola, Shotgun e Sniper custam material industrial

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): a Shotgun pede 15 industrial (era 25 no código); Pistola 10 e Sniper 30. -->

- **Dado** um jogador na loja com os materiais da arma
- **Quando** ele compra a Pistola, a Shotgun ou a Sniper (be52: a Espada e o Machado saíram, custam só matéria)
- **Então** a compra só sai com o industrial da arma (Pistola 10, Shotgun 15, Sniper 30; sem ele, a resposta é "falta material industrial") e o gasta; a loja mostra esse industrial no preço

#### AC-482 — O Arco continua sem material industrial

- **Dado** um jogador na loja sem material industrial
- **Quando** ele compra o Arco
- **Então** a compra sai só com os materiais, como antes

### US-158 — Pistola e Sniper espalham o tiro andando

Como jogador, quero que a Pistola e a Sniper só sejam precisas paradas, para que atirar correndo tenha um custo.

#### AC-483 — Andando, o tiro sai espalhado; parado, sai reto

- **Dado** um jogador com a Pistola ou a Sniper na mão
- **Quando** ele atira tendo andado nos últimos 150 ms (mirando ou não)
- **Então** a bala sai num ângulo sorteado em volta da mira: até 6° para cada lado na Pistola e até 10° na Sniper; parado (mirando ou não), a bala sai exatamente na mira

#### AC-484 — As outras armas não espalham

- **Dado** um jogador com o Arco ou a Shotgun
- **Quando** ele atira andando e sem mirar
- **Então** o tiro sai como antes (a flecha na mira; os chumbos da Shotgun no leque de sempre)

## Fora de escopo

- Armas geradas pela IA na forja (o custo industrial vale para as armas da loja).
- Mostrar na tela um círculo de dispersão em volta da mira.
- Ferramentas (Picareta, Binóculo), C4 e Bateria: continuam com o preço de hoje.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-337 | "Todas as armas menos o arco" = as armas da loja na categoria arma (Espada, Machado, Pistola, Shotgun, Sniper); ferramentas e explosivos não mudam. Os 5 industriais somam ao preço em materiais, que continua o mesmo. | aberta | — |
| ASM-338 | "Sem mira ou andando" espalha; "se estiver parado anula" = mirando e parado o tiro sai reto. Parado sem mirar ainda espalha. | invalidada | O usuário pediu (be49) que parado o ângulo feche também: só andando espalha, mirando ou não. |
| ASM-339 | "Andando" = o boneco se moveu nos últimos 150 ms. A dispersão é um ângulo sorteado por igual dentro do limite: 10° para cada lado na Sniper e 6° na Pistola. | aberta | — |

## Perguntas em aberto

Nenhuma.
