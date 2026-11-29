# Spec: Golpe no bloco — a mão vai até o bloco e a quebra fica mais bonita

> feature: be21-golpe-no-bloco
> status: rascunho

## Contexto

Ao bater num bloco, o braço do boneco vai para onde o rosto olha (a mira do
mouse), não para o bloco: no golpe automático (andar contra o bloco com a mira
apontada para outro lado) a mão "não mexe" em direção ao bloco. E os destroços
de quebra só aparecem na parede roxa (`#`): o bloco escuro e o minério
industrial somem sem animação, e a animação da parede roxa é pobre (4
quadrados cinza).

## Histórias

### US-071 — A mão vai até o bloco a cada golpe

Como jogador, quero ver a mão do boneco ir até o bloco toda vez que eu bato
nele, para que cada golpe tenha resposta visível.

#### AC-236 — O servidor guarda a direção do último golpe

- **Dado** um jogador com o soco pronto encostado num bloco
- **Quando** ele bate no bloco andando contra ele (golpe automático) ou pelo ataque com mira
- **Então** o boneco passa a ter a direção do golpe (`hitAngle`): a do bloco empurrado no golpe automático, mesmo com a mira apontada para outro lado, e a da mira no ataque — e ela vai na view de quem enxerga o boneco

#### AC-237 — O braço vai na direção do golpe, não da mira

- **Dado** o boneco com o rosto olhando para a direita (mira à direita)
- **Quando** chega um golpe novo com a direção do golpe para cima
- **Então** durante o golpe o boneco vira para o bloco (olha para cima) e o braço avança uma célula inteira para cima (`--reach-x` 0 e `--reach-y` -20); terminado o golpe, o rosto volta para a mira

#### AC-238 — Cada golpe recomeça o movimento da mão

- **Dado** o boneco batendo no bloco em sequência
- **Quando** chegam golpes um atrás do outro (cada um muda o contador de golpes)
- **Então** a mão recomeça o movimento a cada golpe (o braço é refeito, com a animação de soco ligada), inclusive quando o bloco só racha

### US-072 — Quebra de bloco mais bonita, para todo material

Como jogador, quero ver o bloco se despedaçar com pedaços da cor dele, para
que quebrar qualquer bloco (roxo, escuro ou minério) seja satisfatório.

#### AC-239 — Todo bloco quebrável deixa destroços

- **Dado** uma view em que há parede roxa, bloco escuro e minério industrial
- **Quando** a view seguinte mostra essas células como caminho
- **Então** as três entram na lista de blocos quebrando, cada uma com o material que era

#### AC-240 — Destroços da cor do material, com poeira

- **Dado** um bloco quebrando
- **Quando** os destroços são desenhados
- **Então** aparecem pelo menos 8 pedaços de tamanhos diferentes, nas cores do material (roxo para a parede, cinza-azulado para o bloco escuro, laranja para o minério), mais uma nuvem de poeira e um clarão, e somem em cerca de 450 ms

### US-073 — Cavar com a Picareta compensa mais que com o soco

Como jogador, quero que soco e Picareta batam em bloco no mesmo ritmo e
quebrem um bloco por golpe, mas a Picareta tire o dobro, para que valha a pena
comprar a Picareta para cavar.

#### AC-241 — O soco em bloco espera 300 ms, o mesmo intervalo da Picareta

- **Dado** um jogador com o soco que acabou de acertar um bloco (com Espaço ou encostando)
- **Quando** ele bate de novo antes de passar 300 ms (600 ms encostando, o dobro)
- **Então** o golpe não sai e o bloco continua igual; depois de 300 ms o golpe sai — o mesmo intervalo da Picareta
- **E** golpe no ar ou em jogador continua com os 100 ms do soco

#### AC-242 — A Picareta bate a cada 300 ms com o dobro do dano do soco

- **Dado** um jogador com a Picareta pronta diante de uma parede roxa inteira
- **Quando** ele bate
- **Então** a parede da frente quebra no primeiro golpe (dano 2, o dobro do soco) e as vizinhas ficam inteiras — um bloco por golpe, como o soco; com menos de 300 ms o golpe seguinte não sai

## Fora de escopo

- Animação na parede que só racha (além da mão indo até ela).
- Som de golpe e de quebra.
- Mudar dano ou vida dos blocos.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-134 | "Mexer a mão" = o braço da arma ir até o bloco atingido em cada golpe; durante o golpe (200 ms) o boneco vira para o bloco e depois volta a olhar para a mira. | aberta | — |
| ASM-135 | A direção do golpe é só para o desenho (como `lookAngle`): nenhuma regra lê `hitAngle`. | aberta | — |
| ASM-136 | Destroços duram 450 ms (antes 300 ms), com 10 pedaços em três tons do material e uma nuvem de poeira. | aberta | — |
| ASM-137 | Depois de o soco acertar um bloco, o próximo soco (em qualquer alvo) espera 300 ms; o intervalo base do soco (100 ms, base do preço das armas) não muda. | aberta | — |
| ASM-138 | O intervalo comum de soco e Picareta em bloco é 300 ms (o último pedido baixou a Picareta de 500 ms); a Picareta tem dano 2 e o preço dela (6) não muda. Pedido do usuário: "mesmo intervalo, a Picareta com o dobro do dano do soco". | aberta | — |
| ASM-139 | "A Picareta também vai quebrar um bloco por golpe" = a área 2×2 vira 1 bloco (o da frente; na diagonal, o do canto) e o máximo de matéria por golpe cai de 4 para 1. | aberta | — |

## Perguntas em aberto

Nenhuma.
