# Spec: Be25 destrocos sem loop

> feature: be25-destrocos-sem-loop
> status: pronta

## Contexto

Bug: quando o jogador quebra um bloco e continua andando ou quebrando outros
blocos, a animação de destroços (be21) fica em loop e nunca some. Causa: a
lista de destroços é guardada em coordenadas da janela; cada passo desloca a
lista, o que reinicia o cronômetro único de 450 ms e muda a chave do elemento
(a animação recomeça do zero).

## Histórias

### US-085 — Destroços tocam uma vez e somem, mesmo com o jogador em ação

Como jogador, quero que os destroços do bloco que quebrei apareçam uma vez e
sumam em ~450 ms, mesmo que eu continue andando ou quebrando blocos, para que
a tela não fique cheia de animação presa.

#### AC-275 — Andar logo depois de quebrar não prende os destroços

- **Dado** que o jogador acabou de quebrar um bloco
- **Quando** ele anda um passo a cada ~100 ms, sem parar, por mais de 450 ms
- **Então** os destroços desse bloco somem em ~450 ms da quebra (a lista de destroços fica vazia)

#### AC-276 — Quebrar outro bloco não estica a vida dos destroços anteriores

- **Dado** que o jogador quebrou um bloco
- **Quando** ele quebra outro bloco 300 ms depois
- **Então** os destroços do primeiro somem em ~450 ms da primeira quebra, e os do segundo em ~450 ms da segunda

#### AC-277 — Os destroços ficam presos ao lugar do mapa enquanto o jogador anda

- **Dado** que há destroços de um bloco na tela
- **Quando** o jogador anda (a janela se desloca)
- **Então** os destroços continuam no mesmo ponto do mapa, sem recomeçar a animação (o elemento não é recriado)

## Fora de escopo

- Mudar a aparência, a duração ou as cores dos destroços (be21).
- Sons de quebra de bloco.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-179 | O comportamento esperado é o da be21: cada quebra anima uma vez, ~450 ms, independentemente do que o jogador faz depois | confirmada | É o que a be21 especificou (AC-041/AC-240); o pedido descreve o desvio disso |
| ASM-180 | A correção vai num branch próprio (`spec/be25-destrocos-sem-loop`) a partir do branch atual, sem misturar o trabalho de áudio não commitado da be24 | confirmada | Ordem direta: só os arquivos desta correção entram no commit |

## Perguntas em aberto

Nenhuma.
