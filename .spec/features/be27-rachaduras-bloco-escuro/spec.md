# Spec: Be27 rachaduras bloco escuro

> feature: be27-rachaduras-bloco-escuro
> status: pronta

## Contexto

O bloco escuro (verde-azulado, zona do meio, 5 de vida) não mostra dano
nenhum: o jogador bate quatro vezes sem ver se está perto de quebrar. A parede
roxa (2 de vida) já ganha a textura `parede-rachada` ao levar golpe. Esta
feature dá ao bloco escuro rachaduras em pixel art que crescem a cada estágio
de vida perdida.

## Histórias

### US-087 — Ver o bloco escuro rachando aos poucos

Como jogador, quero ver o bloco escuro rachar cada vez mais a cada golpe que
ele leva, para saber quanto falta para quebrá-lo.

#### AC-279 — O jogador recebe o estágio da rachadura de cada bloco danificado

- **Dado** um bloco escuro (5 de vida) à vista do jogador
- **Quando** ele leva 1, 2, 3 e 4 pontos de dano
- **Então** a rachadura dele chega ao jogador com estágio 1, 2, 3 e 4, nessa ordem (estágio = quartos da vida perdida, arredondado para cima, entre 1 e 4)

#### AC-280 — A folha de tiles tem quatro rachaduras do bloco escuro, cada uma maior que a anterior

- **Dado** a folha `tiles/caverna` gerada pela skill de pixel art
- **Quando** se leem os quadros `escuro-rachado-1` a `escuro-rachado-4`
- **Então** os quatro existem (16x16) e cada um tem mais pixels de rachadura que o anterior, contendo todos os pixels do estágio anterior (a rachadura cresce, não muda de lugar)

#### AC-281 — O mapa pinta a rachadura do estágio certo sobre o bloco escuro

- **Dado** um bloco escuro com rachadura de estágio N à vista
- **Quando** a célula é pintada com os sprites
- **Então** o quadro `escuro-rachado-N` é desenhado por cima da pedra escura; e a parede roxa rachada continua usando `parede-rachada`

#### AC-282 — Mudar de estágio repinta a célula

- **Dado** um bloco escuro já pintado com rachadura de estágio 1
- **Quando** chega uma view com o mesmo bloco no estágio 2
- **Então** a célula é repintada (a assinatura da célula muda com o estágio)

## Fora de escopo

- Rachaduras no minério (`i`) e na rocha da borda (inquebrável).
- Novos estágios para a parede roxa: ela tem 2 de vida e continua com a rachadura única.
- Som de rachar (be24).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-181 | "Blocos verdes" são os blocos escuros (`D`, pedra cinza-azulada da zona do meio) e "roxos" são as paredes (`#`) | confirmada | São os únicos blocos quebráveis com essas cores na folha `tiles/caverna`; ordem direta, interpretação registrada |
| ASM-182 | Um sprite por estágio de vida perdida: o bloco escuro tem 5 de vida, então 4 estágios visíveis (1 a 4 de dano); o 5º golpe quebra | confirmada | Decorre de `DARK_WALL_HEALTH = 5`; o estágio é calculado em quartos da vida, então segue certo se a vida mudar |
| ASM-183 | A mina disfarçada de bloco escuro racha igual a ele (senão o disfarce cai) | confirmada | A view já manda a mina como `D`; a rachadura vem do mesmo dano |

## Perguntas em aberto

Nenhuma.
