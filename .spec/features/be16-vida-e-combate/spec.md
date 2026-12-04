# Spec: Vida e combate entre jogadores

> feature: be16-vida-e-combate
> status: rascunho

## Contexto

Até a be14 as armas só quebravam paredes: ninguém tinha vida. Esta feature
dá **100 de vida** a cada jogador, faz as armas da loja **machucarem o time
adversário** e ajusta cada item para o combate: Espada e Picareta dão um
**avanço (dash)**, Arco e Pistola ganham dano e ritmo novos, e o C4 machuca
por distância, cresce quando empilhado e explode com partículas e tremor de
tela. De carona, o tiro da pistola e o dash ganham animações melhores.

Quebrar parede continua como na be14: o dano em parede (o campo `damage`) é
separado do dano em jogador (novo).

### Catálogo (o que muda)

<!-- Tabela da época da be16. Hoje: Espada com golpe de 28 e dash de 3 células que tira 33 (be46, commit cb6ac7e); Arco com 35 (be46 AC-480); Pistola a 450 ms entre balas (be22). -->

| Item | Dano em jogador | Outras mudanças |
|---|---|---|
| Picareta | 10 (15 desde a be17) | dash de 2 células, como a Espada (sem dash e cavando 4×4 desde a be17); intervalo 500 ms; continua quebrando parede num golpe |
| Espada | 10 | dash de 2 células; intervalo 400 ms; continua rachando parede |
| Arco | 33,4 | intervalo 300 ms; 1 flecha, que volta sozinha 300 ms (be17; era 100 ms) depois do tiro por 1 de matéria (3 flechas matam) |
| Pistola | 25 | 6 balas; intervalo 150 ms (be17; era 500 ms); a recarga (R) leva 600 ms (be17; era 300 ms) (4 tiros matam) |
| C4 | por distância | ≤1 bloco: 100 · 2 blocos: 80 · −20 por bloco até o raio; cada C4 extra na mesma célula: +1 no raio e +20 em cada anel |

## Histórias

### US-051 — Ter vida e ver a vida de todos

Como jogador, quero ter vida e ver a minha e a dos outros, para saber quando
atacar e quando fugir.

#### AC-167 — Todo jogador começa com 100 de vida

- **Dado** a caverna sem ninguém
- **Quando** um jogador entra num time
- **Então** ele aparece na base com 100 de vida (a view dele mostra vida 100)

#### AC-168 — Barra de vida no HUD de cima

- **Dado** um jogador na caverna com 67 de vida
- **Quando** a tela desenha o HUD
- **Então** o HUD de cima mostra a barra "Vida" com "67/100" e a barra preenchida em 67%

#### AC-169 — Barra de vida sobre cada boneco visível

- **Dado** um jogador que enxerga um inimigo com 80 de vida
- **Quando** a caverna é desenhada
- **Então** aparece uma barrinha de vida em cima do boneco do inimigo, preenchida em 80%
- **E** o próprio boneco do jogador também mostra a barrinha dele

#### AC-170 — Vida zerada: renasce na base

- **Dado** um jogador com armas compradas e pontos de matéria, longe da base
- **Quando** a vida dele chega a 0
- **Então** ele reaparece na hora na base do time com 100 de vida
- **E** mantém as armas da barra e os pontos de matéria

#### AC-171 — Aliado não leva dano

- **Dado** dois jogadores do mesmo time, um na frente do outro
- **Quando** um deles ataca o aliado com Espada, Arco, Pistola ou C4
- **Então** a vida do aliado não muda
- **E** a flecha ou a bala atravessa o aliado e segue voando

### US-052 — Avançar com a Espada e a Picareta

Como jogador, quero que a Espada e a Picareta deem um avanço rápido para a
frente, para alcançar e ferir o inimigo.

#### AC-172 — Espada avança até 3 células na mira

<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun): o dash vai ao clique direito, anda 3 células e espera 3 s entre um e outro. -->

- **Dado** um jogador com a Espada na mão e caminho livre à frente
- **Quando** ele aperta o clique direito
- **Então** o boneco avança 3 células na direção da mira, em uma das 8 direções (retas ou diagonais)
- **E** na diagonal ele não passa espremido entre duas paredes que se tocam pela quina
- **E** se houver parede, rocha, bandeira ou jogador antes disso, ele para na última célula livre

#### AC-173 — Dash da Espada fere o inimigo no caminho

<!-- Alterado por be46-balanco-espada-machado: o dash tira 33 (AC-467); desde a be22 ele atravessa o inimigo em vez de parar nele. -->

- **Dado** um jogador com a Espada e um inimigo com 100 de vida a 2 células, na mira
- **Quando** ele dá o dash (clique direito)
- **Então** o inimigo fica com 67 de vida

#### AC-174 — Picareta fere quem ela bate e quebra parede num golpe

- **Dado** um jogador com a Picareta na mão (sem dash desde a be17, ver AC-194)
- **Quando** ele aperta Espaço com um inimigo colado na mira, e depois com uma parede inteira colada na mira
- **Então** no primeiro golpe o inimigo perde 15 de vida (be17, ver AC-195)
- **E** no segundo a parede quebra num golpe só (ganhando 1 ponto de matéria)

### US-053 — Acertar inimigos com Arco e Pistola

Como jogador, quero que flechas e balas firam o inimigo, para lutar à
distância.

#### AC-175 — Arco: flecha tira 35 e atira a cada 600 ms

<!-- Alterado por be46-balanco-espada-machado: a flecha tira 35 (AC-480; era 33,4). -->

- **Dado** um jogador com o Arco e um inimigo com 100 de vida na mira
- **Quando** ele dispara e a flecha chega ao inimigo
- **Então** a flecha para no inimigo e ele fica com 65 de vida
- **E** um novo disparo só sai 600 ms depois do anterior (be22, AC-260; era 300 ms), e a terceira flecha que acerta faz o inimigo renascer

#### AC-184 — Arco tem 1 flecha, que volta sozinha em 300 ms

- **Dado** um jogador com o Arco recém-comprado (1 flecha) e pontos de matéria
- **Quando** ele dispara
- **Então** a carga fica em 0 e, 300 ms depois (era 100 ms; be17, ver AC-200), volta a 1 sozinha (600 ms desde a be22, AC-260), cobrando 1 ponto de matéria
- **E** sem matéria a flecha não volta, e o Arco não dispara até ele recarregar

#### AC-176 — Pistola: 6 balas de 25 de dano

- **Dado** um jogador com a Pistola recém-comprada e um inimigo com 100 de vida na mira
- **Quando** ele dispara e a bala chega ao inimigo
- **Então** a bala para no inimigo, que fica com 75 de vida
- **E** a carga começa com 6 balas e cai para 5

#### AC-177 — Recarga da Pistola leva 600 ms

- **Dado** um jogador com a Pistola com balas faltando e pontos de matéria para recarregar
- **Quando** ele recarrega (tecla R) e logo em seguida dispara
- **Então** a recarga cobra os pontos de matéria e enche a carga
- **E** o disparo feito antes de 600 ms não sai; depois de 600 ms, sai (era 300 ms; be17, ver AC-198)

### US-054 — C4 que fere por distância

Como jogador, quero que o C4 fira mais quem está perto e que empilhar C4 dê
uma explosão maior, para armar emboscadas.

#### AC-178 — C4: 1 bloco mata, 2 blocos tira 80

- **Dado** um C4 plantado, um inimigo a 1 bloco dele e outro a 2 blocos (ambos com 100 de vida)
- **Quando** o dono detona (tecla F)
- **Então** o inimigo a 1 bloco morre e renasce na base
- **E** o inimigo a 2 blocos fica com 20 de vida, e quem está além do raio não leva dano

#### AC-179 — Dois C4 na mesma célula: explosão maior e mais forte

- **Dado** dois C4 do mesmo dono plantados na mesma célula e inimigos a 2 e a 3 blocos dela
- **Quando** o dono detona
- **Então** o inimigo a 2 blocos morre (100 de dano) e o de 3 blocos fica com 20 de vida (80 de dano)
- **E** as paredes a até 3 células da célula também quebram

#### AC-180 — A explosão solta partículas

- **Dado** um jogador que enxerga a célula de um C4
- **Quando** o C4 explode
- **Então** aparecem partículas de explosão (fogo e fumaça) espalhando a partir da célula, do tamanho do raio
- **E** elas somem sozinhas em menos de 1 segundo

#### AC-181 — Explosão perto treme a tela

- **Dado** um jogador a até 5 células de um C4
- **Quando** o C4 explode
- **Então** a tela do jogador treme
- **E** um jogador mais longe que isso não tem a tela tremida

### US-055 — Ver o tiro da pistola e o dash com mais impacto

Como jogador, quero que o tiro da pistola e o dash da espada pareçam fortes,
para sentir o golpe.

#### AC-182 — Tiro da pistola tem clarão e bala com rastro

- **Dado** um jogador com a Pistola na mão
- **Quando** ele dispara
- **Então** aparece um clarão rápido na ponta da arma do boneco
- **E** a bala é desenhada com um rastro luminoso, diferente da flecha do Arco

#### AC-183 — Dash deixa rastro e corte

- **Dado** um jogador com a Espada ou a Picareta na mão
- **Quando** ele dá o dash
- **Então** o boneco desliza as células do avanço (a câmera acompanha, sem pular)
- **E** aparece um rastro do boneco no caminho e um corte em arco na frente, que somem sozinhos

## Fora de escopo

- Captura da bandeira e placar.
- Cura, escudo ou regeneração de vida.
- Dano em jogador das armas criadas por IA além do campo `damage` (ver ASM-100).
- Tempo de espera ou tela de morte: o renascimento é imediato.
- Mudanças de preço da loja.

## Suposições

<!-- Hoje (be54-saque-lapide): ASM-093 não vale mais para armas e matéria. Ao morrer, os itens e metade dos pontos de matéria ficam na lápide; ele renasce só com o soco e a outra metade. -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-093 | Vida zerada renasce na hora na base do time com 100 de vida, mantendo armas e pontos de matéria | confirmada | Usuário escolheu "Renasce na base" em 2026-11-28 |
| ASM-094 | Dash de Espada e Picareta: até 2 células na mira, para antes de parede/rocha/bandeira/jogador; o primeiro inimigo no caminho leva 10 de dano | confirmada | Usuário escolheu "Avança 2 células" em 2026-11-28 |
| ASM-095 | Quebrar parede continua como na be14; o dano em jogador é um valor separado | confirmada | Usuário escolheu "Paredes como hoje" em 2026-11-28 |
| ASM-096 | C4: dano = 100 + 20 × (C4 extras) − 20 × (distância − 1), com distância em blocos (o maior entre Δx e Δy); raio = 2 + C4 extras na mesma célula | confirmada | Usuário escolheu "−20 por bloco, +1 raio" em 2026-11-28; a fórmula de distância (Δx/Δy) é palpite |
| ASM-097 | Sem fogo amigo: só o time adversário leva dano (o dono do C4 também não — desde a be17 o dono se fere, ver ASM-120) | confirmada | Usuário escolheu "Não machuca aliado" em 2026-11-28 |
| ASM-098 | Barra de vida no HUD de cima e sobre cada boneco visível | confirmada | Usuário escolheu "HUD + sobre os bonecos" em 2026-11-28 |
| ASM-099 | Pistola: a recarga segue cobrando matéria e trava o disparo por 200 ms (depois mudou para 300 ms, ver ASM-105) | confirmada | Usuário escolheu "200 ms e custa matéria" em 2026-11-28 |
| ASM-100 | Soco e armas da IA também ferem inimigos com o próprio `damage` (soco = 1), pelo mesmo golpe/projétil | aberta | — |
| ASM-101 | "Perto" para tremer a tela = até 5 células do centro da explosão; partículas duram 600 ms | aberta | — |
| ASM-102 | O golpe automático (andar contra a parede) com Espada/Picareta segue sem dash | aberta | — |
| ASM-104 | Intervalos dobrados depois de jogar: Espada 400 ms, Picareta 500 ms, Arco 300 ms (o pedido era 150 ms), Pistola 500 ms entre balas; a trava de 200 ms da recarga não muda | confirmada | Usuário achou rápido demais e escolheu "O dobro do atual" em 2026-11-28 |
| ASM-105 | Arco com 1 flecha e recarga automática de 100 ms que custa 1 de matéria (sem matéria não recarrega); recarga da Pistola (R) passa de 200 para 300 ms | confirmada | Usuário pediu e escolheu "Automática, custa matéria" em 2026-11-28 |
| ASM-103 | O dash segue a direção reta (cima/baixo/esquerda/direita) mais próxima da mira, sem diagonal | invalidada | Usuário pediu dash também na diagonal em 2026-11-28: a mira escolhe entre 8 direções |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-048 | Pedido do usuário no meio da especificação: melhorar a animação do tiro da pistola e do dash da espada — entra nesta feature? | respondida | Sim: virou a história US-055 (2026-11-28) |
