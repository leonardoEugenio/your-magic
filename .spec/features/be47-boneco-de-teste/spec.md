# Spec: Boneco de teste (espantalho) ao lado da casa

> feature: be47-boneco-de-teste
> status: rascunho

## Contexto

Para testar armas e magias sem precisar de outro jogador, o usuário pediu um boneco de teste ao lado da casa onde
se nasce: ele mostra em cima dele o dano que sofreu, pisca vermelho quando morre e toca o som de acerto em quem bate.
O boneco tem a cara de um espantalho (arte da skill pixel-art, `public/sprites/personagens/espantalho.png`).

## Histórias

### US-154 — Um espantalho para bater ao lado da casa

Como jogador, quero um espantalho parado ao lado da minha casa, para testar o dano das minhas armas quando quiser.

#### AC-473 — Cada casa tem um espantalho no quintal
<!-- Alterado por be61-construcoes-da-base: os espantalhos só existem fora da produção (NODE_ENV diferente de production); antes existiam sempre. -->

- **Dado** uma partida nova
- **Quando** a caverna é criada
- **Então** há um espantalho na lateral de cada casa (colado na parede de cima, do lado de fora, no meio dela, num chão livre), com 100 de vida, que não anda; ele não aparece na tabela de jogadores nem na lista do fim da partida, e a partida não fica viva só com espantalhos

#### AC-474 — Bater no espantalho tira vida e toca o som de acerto

- **Dado** um jogador ao lado do espantalho da própria casa
- **Quando** ele bate no espantalho com uma arma (ex.: o golpe da Espada)
- **Então** o espantalho perde a vida do golpe (100 → 72) e a tela de quem bateu toca o som de acerto (o contador de acertos sobe 1); o jogador do outro time não fere o espantalho da casa alheia

#### AC-475 — O espantalho morre e volta sozinho

- **Dado** um espantalho com pouca vida
- **Quando** um golpe zera a vida dele
- **Então** ele fica morto por 2 segundos e volta com 100 de vida no mesmo lugar; a morte não conta abate para quem bateu nem morte no placar

#### AC-476 — O espantalho fica preso no chão

- **Dado** um espantalho
- **Quando** um dash o atravessa ou uma torreta inimiga está perto dele
- **Então** ele leva o dano do dash mas não é empurrado, e a torreta não atira nele

### US-155 — Ver o dano no espantalho

Como jogador, quero ver em cima do espantalho quanto de dano ele levou e quando morreu, para entender quanto a minha arma tira.

#### AC-477 — O dano aparece em cima do espantalho

- **Dado** um espantalho visível na tela com 100 de vida
- **Quando** a vida dele cai para 72 e depois para 57
- **Então** aparecem em cima dele os números "-28" e "-15", cada um subindo e sumindo em menos de 1 segundo; vida subindo (ao voltar) não mostra número

#### AC-478 — Morto, o espantalho pisca vermelho

- **Dado** um espantalho visível na tela
- **Quando** ele morre
- **Então** em vez da lápide ele continua no lugar piscando vermelho (troca entre vermelho e a cor normal a cada 150 ms) até voltar

#### AC-479 — O espantalho tem a arte de espantalho e balança ao ser atingido

- **Dado** um espantalho visível na tela
- **Quando** ele é desenhado, parado ou logo depois de levar um golpe
- **Então** a tela usa o quadro `espantalho` da folha do espantalho e, nos 250 ms depois do golpe, os quadros de balanço (`espantalho-balanca-esq`, `espantalho-balanca-dir`)

## Fora de escopo

- Espantalho na casa do adversário que se possa ferir (cada time bate no da própria casa).
- Contar acertos ou dano total (DPS) num painel.
- Mostrar números de dano em jogadores de verdade.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-331 | O espantalho é um "jogador" especial do time adversário, marcado como boneco, que não anda: assim todas as armas (golpe, dash, giro, tiro, explosão) já o acertam do mesmo jeito que acertam um inimigo. | aberta | — |
| ASM-332 | "Ao lado da casa de spawn" = no quintal, 2 células para fora da porta e 2 acima (não tapa a porta). Há um espantalho por casa. | invalidada | O usuário pediu o espantalho "na lateral da casa": ver ASM-342. |
| ASM-342 | "Na lateral da casa" = colado na parede de cima da casa (a parede sem porta), do lado de fora, no meio dela. | aberta | — |
| ASM-333 | "Som de hit nele" = o mesmo som de acerto que toca para quem acerta um inimigo (só para quem bateu). | aberta | — |
| ASM-334 | Morto, o espantalho volta em 2 s com a vida cheia. Não é empurrado nem alvo de torreta (para não sair do lugar nem gastar munição da torreta). | aberta | — |
| ASM-335 | O nome em cima do espantalho é "Espantalho" seguido da cor da casa (os nomes precisam ser diferentes na tela). | aberta | — |

## Perguntas em aberto

Nenhuma.
