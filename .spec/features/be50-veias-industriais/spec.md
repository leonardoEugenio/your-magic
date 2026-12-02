# Spec: Veias de minério industrial

> feature: be50-veias-industriais
> status: rascunho

## Contexto

Hoje cada minério industrial nasce sozinho, sorteado parede a parede, e fica espalhado pelo mapa. O usuário
quer que ele forme **veias**: cada minério que nasce pode fazer nascer outro do lado, com uma chance que cai a
cada geração — 15% nos vizinhos do primeiro, 10% nos vizinhos dos filhos, 6,67% nos dos netos, 4,44%… (divide
por 1,5 a cada geração).

## Histórias

### US-160 — O minério industrial nasce em veias

Como jogador, quero achar o minério industrial agrupado em veias, para que valha a pena cavar atrás dele quando encontro um.

#### AC-488 — A chance de o minério crescer para o lado cai 1,5 vez a cada geração

- **Dado** um minério industrial que acabou de nascer no gerador do mapa, na terra de ninguém
- **Quando** o gerador sorteia se cada parede vizinha (em cima, embaixo, esquerda, direita) vira minério também
- **Então** a chance é 15% para os vizinhos do primeiro minério da veia, 10% para os vizinhos dos filhos, 6,67% para os dos netos, 4,44% para os dos bisnetos, e assim por diante (cada geração divide por 1,5)

#### AC-489 — Cada vizinho é sorteado na chance da geração do minério que o gerou

- **Dado** um mapa todo de parede com o primeiro minério de uma veia no meio
- **Quando** o sorteio de um vizinho dele sai abaixo de 15% e o de um vizinho desse filho sai 9% (abaixo de 10%) ou 11% (acima)
- **Então** o vizinho do primeiro vira minério; o neto vira minério com 9% e continua parede com 11%

#### AC-490 — A veia só cresce sobre parede

- **Dado** um minério ao lado de caminho, base, borda ou outro minério
- **Quando** a veia cresce
- **Então** só paredes (roxa ou escura) viram minério; caminho, rocha da borda, bandeira e o minério que já existe não mudam

#### AC-491 — No mapa gerado, o minério aparece agrupado

- **Dado** 20 mapas gerados com sementes diferentes
- **Quando** contamos os minérios que têm outro minério colado do lado (em cima, embaixo, esquerda ou direita)
- **Então** pelo menos 30% dos minérios estão colados em outro (hoje, nascendo sozinhos, quase nenhum está)

#### AC-492 — Nasce mais minério nas duas zonas

- **Dado** 20 mapas gerados com sementes diferentes
- **Quando** contamos o minério de cada zona
- **Então** a base (blocos roxos) tem entre 2% e 4% das paredes em minério (antes ~0,5%) e a terra de ninguém entre 4,5% e 8% (antes ~2%), mais comum no meio

### US-161 — Veias menores na base

Como jogador, quero que as veias perto das bases sejam menores, para que o minério grande fique na terra de ninguém e valha a pena sair para buscar.

#### AC-493 — Na base a chance começa na metade e as veias são menores

- **Dado** uma veia que começa na base (blocos roxos)
- **Quando** o gerador sorteia os vizinhos dela
- **Então** a chance é 7,5% para os vizinhos do primeiro minério, 5% para os dos filhos, e assim por diante (divide por 1,5); nos mapas gerados, as veias da base têm em média menos minério que as do meio

## Fora de escopo

- Mudar a Picareta, a vida do minério ou quanto material industrial ele dá.
- Veias que crescem na diagonal.
- Mostrar a veia de outro jeito na tela (o desenho do minério continua o mesmo).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-343 | "Nascer uma do lado da outra" = os 4 vizinhos de lado (em cima, embaixo, esquerda, direita), cada um sorteado à parte; diagonal não conta. | confirmada | O usuário escolheu "sorteio por vizinho": cada lado tem sua chance e a veia se ramifica. |
| ASM-344 | Menos veias começam do que minérios soltos nasciam antes (ORE_RATIO baixou por minério), mas cada veia é maior. | invalidada | O usuário pediu depois mais minério nas duas zonas (ASM-346). |
| ASM-346 | "Deixar nascer mais", "aumentar o spawn dos dois" e "deve spawnar mais veias" = começam mais veias nas duas zonas: o minério fica em ~2,9% das paredes da base e ~5,9% das do meio (antes das veias: 0,5% e 2%). As veias continuam na regra de 15% dividida por 1,5. Os tetos da regra do be19 (AC-215) sobem para 4% na base e 8% no meio. | aberta | — |
| ASM-347 | "Diminua o tamanho das veias na parte da base" = a veia que começa na base usa metade da chance inicial (7,5% em vez de 15%), com a mesma divisão por 1,5. A zona é a do primeiro minério da veia, mesmo que ela cresça para a outra zona. Com isso a base fica em ~2,2% de minério (veia média de 1,4 minério na base e de 2 no meio). | aberta | — |
| ASM-345 | A veia cresce sobre qualquer parede (roxa ou escura), mesmo atravessando de uma zona para a outra; nunca sobre caminho, borda, bandeira ou minério que já existe. A mineradora e as minas vêm depois e podem tapar minério, como hoje. | aberta | — |

## Perguntas em aberto

Nenhuma.
