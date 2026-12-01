# Spec: Sons da cura, da munição e do passo

> feature: be43-sons-cura-municao
> status: rascunho

## Contexto

Três ajustes de som pedidos pelo usuário: o passo (be41) está alto demais; a cura (be40) ainda toca o som
provisório e passa a tocar a lata de refrigerante aprovada (`cura-refrigerante-v1`); e quando a munição de uma
arma acaba, o próprio jogador ouve um "plin" metálico (`cura-plin-v5`, gerado na skill `gerar-audio`).

## Histórias

### US-141 — Ouvir o que acontece sem que o passo encubra

Como jogador, quero ouvir a cura com o som certo e o passo mais discreto, para que o barulho de andar não
canse e a cura soe como uma lata de refrigerante abrindo.

#### AC-425 — O passo fica mais baixo

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `passo`
- **Então** ele fica a cerca de −37 dB efetivos (6 dB abaixo dos −31 de antes) e o catálogo continua cabendo em 15 dB de diferença

#### AC-426 — A cura toca a lata de refrigerante aprovada

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `cura-refrigerante`
- **Então** ele toca a variação aprovada `cura-refrigerante-v1` (em mono, aprovada na `gerar-audio`), na altura original, a cerca de −27 dB efetivos

### US-142 — Saber que a munição acabou

Como jogador, quero ouvir um aviso quando a munição da minha arma acaba, para recarregar ou trocar de arma
sem precisar olhar a barra.

#### AC-427 — O tiro que zera a munição toca o "plin" só para quem atirou

- **Dado** um jogador com uma arma de distância com 1 tiro (ou um C4 com 1 carga)
- **Quando** ele dispara (ou planta) e a munição chega a 0
- **Então** o jogo registra o som `sem-municao` na posição dele, que só ele recebe; os tiros que não zeram a munição não tocam o som

#### AC-428 — O "plin" é a variação aprovada, em mono, sem lado

- **Dado** o catálogo de sons do jogo
- **Quando** se olha o som `sem-municao`
- **Então** ele toca a `cura-plin-v5` aprovada na `gerar-audio`, em mono, no centro (sem lado), a cerca de −25 dB efetivos (como a moeda da compra)

## Fora de escopo

- Munição da torreta (não é arma do jogador).
- Som ao clicar com a arma já sem munição.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-300 | "Passo mais baixo" = 6 dB a menos (de −31 para −37 dB), o máximo que cabe nos 15 dB de diferença do catálogo. | aberta | — |
| ASM-301 | "A munição acabar" = o tiro (ou C4 plantado) que deixa a arma com 0 de munição. Armas que recarregam sozinhas (o arco, carga de 1 flecha) não tocam o som, senão ele soaria a cada flecha. | aberta | — |
| ASM-302 | O "plin" é um som pessoal: só quem ficou sem munição ouve, na própria posição, como a moeda da compra. | aberta | — |
| ASM-303 | O volume da cura fica como o do som provisório (−27 dB, como a construção). | aberta | — |

## Perguntas em aberto

Nenhuma.
