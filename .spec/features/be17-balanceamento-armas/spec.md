# Spec: Balanceamento das armas

> feature: be17-balanceamento-armas
> status: rascunho

## Contexto

Depois de jogar a be16 (vida e combate), as armas da loja precisam de ajuste:
a Picareta vira ferramenta de cavar (área grande, sem dash), a Espada fica
mais certeira no combate e quebra menos parede, a Pistola vira uma arma de
rajada (tiro automático segurando o mouse) e o Arco recarrega mais devagar.
O C4 passa a ferir também quem o acionou e a empurrar quem sobrevive. De carona,
o tiro e a explosão passam a **iluminar a caverna**: a luz da bala, da flecha
e da explosão revela quem estiver escondido na sombra, o que dá ao tiro um
papel de reconhecimento e ao jogador escondido um risco novo.

### Catálogo (o que muda em relação à be16)

<!-- Tabela da época da be17. Depois: Pistola a 450 ms entre balas (be22); Picareta de 1 bloco por golpe (be21); a Espada não racha bloco (commit cb6ac7e). -->

| Item | Antes (be16) | Agora |
|---|---|---|
| Espada | dash de 2; dano só na célula da frente; racha um quadrado 3×3 de parede | mantém o dash; o dano pega uma faixa de 3 células de largura; racha só a parede da frente |
| Picareta | dash de 2; 10 de dano; quebra a parede da frente (e as vizinhas) num golpe | sem dash; 15 de dano em quem está colado à frente; quebra uma área de 4×4 paredes à frente num golpe; no máximo 4 pontos de matéria por golpe |
| Pistola | 6 balas; 500 ms entre tiros; recarga (R) de 300 ms | 6 balas; 150 ms entre tiros; recarga (R) de 600 ms; segurar o mouse dispara sem parar |
| Arco | 1 flecha; volta sozinha em 100 ms | 1 flecha; volta sozinha em 300 ms |
| C4 | fere por distância só inimigos | fere por distância inimigos **e quem acionou**; empurra 3 células quem sobrevive no raio (inimigos, dono e aliados) |

## Histórias

### US-056 — O tiro ilumina a caverna por onde passa

Como jogador, quero que a bala e a flecha iluminem o caminho, para enxergar
quem está escondido na sombra quando eu atiro.

#### AC-185 — A luz do tiro revela um inimigo na sombra

- **Dado** um atirador num corredor reto e um inimigo parado a 9 células dele no mesmo corredor (fora das 7 células de visão)
- **Quando** a bala do atirador passa a 1 célula do inimigo
- **Então** a view do atirador mostra o inimigo e as células em volta da bala
- **E** a view lista essas células como iluminadas

#### AC-186 — Atrás de parede a luz não revela

- **Dado** um observador com uma parede inteira entre ele e o caminho de uma bala, fora das 7 células de visão
- **Quando** a bala passa ao lado de um inimigo escondido
- **Então** a view do observador não mostra o inimigo nem as células iluminadas

#### AC-187 — A luz segue a bala e some quando ela some

- **Dado** uma bala voando
- **Quando** o servidor monta a view
- **Então** ficam iluminadas as células a até 1 célula da bala e o rastro das até 3 células que ela acabou de percorrer
- **E** quando a bala para (parede, inimigo ou fim do alcance), essas células voltam a ficar escuras na view seguinte

#### AC-188 — A tela clareia as células iluminadas, mesmo longe

- **Dado** uma view com uma célula iluminada a 9 células do jogador (fora do raio de visão)
- **Quando** a tela desenha a sombra da visão
- **Então** a célula iluminada fica clara (escuridão de no máximo 0,2)
- **E** as células não iluminadas fora do raio continuam escuras como antes

#### AC-210 — O próprio tiro nunca some na sombra

- **Dado** um jogador que atirou e cuja bala está numa célula da tela que ele não enxerga (na sombra ou atrás de uma quina)
- **Quando** o servidor monta a view dele
- **Então** a view dele mostra a própria bala
- **E** a view de outro jogador no mesmo lugar, que não atirou, não mostra essa bala

### US-057 — Tiro com mais movimento e destaque

Como jogador, quero que o tiro deslize e brilhe no mapa, para acompanhar a
bala com os olhos e sentir o disparo.

#### AC-189 — O projétil desliza, brilha e deixa rastro

- **Dado** uma bala da Pistola ou uma flecha do Arco à vista do jogador
- **Quando** chega a próxima view com o projétil mais à frente
- **Então** a tela move o mesmo desenho até a posição nova com uma transição contínua (sem trocar de elemento)
- **E** o projétil é desenhado com um brilho em volta e um rastro mais longo que o de antes (a bala da Pistola, amarelo; a flecha, clara)

### US-058 — Espada mais certeira e menos destrutiva

Como jogador, quero que o dash da Espada acerte um pouco mais para os lados e
quebre pouca parede, para ela ser arma de combate e não de cavar.

#### AC-190 — O dano do dash da Espada pega 3 células de largura

<!-- be22 (AC-249): a faixa de 3 vale no caminho todo, não só no fim do dash. -->

- **Dado** um jogador com a Espada e um inimigo com 100 de vida na célula ao lado da célula da frente do fim do dash (uma célula para o lado da linha da mira)
<!-- Alterado por be46-balanco-espada-machado: o dash tira 33 (AC-467). -->

- **Quando** ele dá o dash
- **Então** o inimigo fica com 67 de vida
- **E** um inimigo a 2 células para o lado não leva dano

#### AC-191 — A Espada não racha parede

<!-- be22 (AC-248): o golpe na parede sai quando o dash termina. -->
<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun): a Espada não racha mais bloco; só soco, Picareta e C4 quebram. -->

- **Dado** um jogador com a Espada, de frente para uma parede inteira com paredes inteiras dos dois lados dela
- **Quando** ele dá o dash até a parede
- **Então** o dash para antes da parede e nenhuma parede leva golpe
- **E** as paredes vizinhas continuam inteiras

### US-059 — Picareta que cava em área

Como jogador, quero que a Picareta abra um buraco grande à minha frente,
para cavar túneis rápido.

#### AC-192 — A Picareta quebra um bloco por golpe, o da frente

<!-- Alterado por be19-mapa-zonas: a área da Picareta caiu de 4×4 para 2×2 e ela bate com a força do soco (1 de dano: a parede roxa cai em 2 golpes). -->
<!-- Alterado por be21-golpe-no-bloco: a Picareta quebra um bloco por golpe (o da frente), como o soco, com o dobro do dano (2). -->

- **Dado** um jogador com a Picareta, mirando para a direita, cercado de paredes inteiras
- **Quando** ele golpeia (Espaço)
- **Então** a parede da frente quebra de uma vez (dano 2) e as vizinhas ficam inteiras
- **E** rocha e bandeira à frente não mudam

#### AC-193 — Na diagonal a Picareta quebra o bloco do canto

<!-- Alterado por be19-mapa-zonas: a área da Picareta caiu de 4×4 para 2×2 e ela bate com a força do soco (1 de dano: a parede roxa cai em 2 golpes). -->
<!-- Alterado por be21-golpe-no-bloco: a Picareta quebra um bloco por golpe (o da frente), como o soco, com o dobro do dano (2). -->

- **Dado** um jogador com a Picareta, mirando para baixo e para a direita (45°), cercado de paredes inteiras
- **Quando** ele golpeia
- **Então** num golpe quebra só a parede uma célula à direita e uma abaixo dele

#### AC-194 — A Picareta não tem dash

- **Dado** um jogador com a Picareta e caminho livre à frente
- **Quando** ele golpeia
- **Então** o boneco fica na mesma célula (nenhum dash conta)

#### AC-195 — A Picareta tira 15 só de quem ela bate

- **Dado** um jogador com a Picareta e um inimigo com 100 de vida colado na frente dele, na mira
- **Quando** ele golpeia
- **Então** o inimigo fica com 85 de vida e nenhuma parede quebra nesse golpe
- **E** um inimigo que não está colado à frente não leva dano quando a Picareta quebra a parede

#### AC-196 — No máximo 1 ponto de matéria por golpe da Picareta

<!-- Alterado por be19-mapa-zonas: a área da Picareta caiu de 4×4 para 2×2 e ela bate com a força do soco (1 de dano: a parede roxa cai em 2 golpes). -->
<!-- Alterado por be21-golpe-no-bloco: a Picareta quebra um bloco por golpe (o da frente), como o soco, com o dobro do dano (2). -->

- **Dado** um jogador com a Picareta e 0 pontos de matéria, cercado de paredes inteiras
- **Quando** ele golpeia uma vez e quebra a parede da frente
- **Então** ele fica com 1 ponto de matéria

### US-060 — Pistola de rajada

Como jogador, quero que a Pistola atire rápido e sem parar enquanto seguro o
mouse, com uma recarga mais lenta, para trocar tiros em rajada.

#### AC-197 — Pistola: 6 balas e 450 ms entre tiros

<!-- be22: era 150 ms; o usuário pediu 450 ms em 2026-11-29. -->

- **Dado** um jogador com a Pistola recém-comprada
- **Quando** ele dispara, tenta de novo 449 ms depois e de novo 450 ms depois do primeiro
- **Então** a carga começa com 6 balas, o tiro de 449 ms não sai e o de 450 ms sai (sobram 4 balas)

#### AC-198 — Recarga da Pistola (R) leva 600 ms

- **Dado** um jogador com a Pistola com balas faltando e pontos de matéria para recarregar
- **Quando** ele recarrega (tecla R) e tenta disparar 500 ms depois e de novo 600 ms depois
- **Então** a recarga cobra os pontos de matéria e enche a carga
- **E** o disparo de 500 ms não sai; o de 600 ms sai

#### AC-199 — Segurar o mouse dispara sem parar

- **Dado** um jogador na caverna
- **Quando** ele aperta o botão do mouse na tela do jogo e segura
- **Então** o navegador pede ataque de novo, repetidamente, enquanto o botão está apertado (o servidor decide o ritmo)
- **E** ao soltar o botão (ou sair da janela) os pedidos param

### US-061 — Arco com recarga mais lenta

Como jogador, quero que a flecha demore um pouco mais para voltar, para o
Arco não virar metralhadora.

#### AC-200 — A flecha do Arco volta em 600 ms

<!-- be22 (AC-260): era 300 ms; o Arco atirava rápido demais. -->

- **Dado** um jogador com o Arco recém-comprado (1 flecha) e pontos de matéria
- **Quando** ele dispara
- **Então** a carga fica em 0 e continua em 0 aos 599 ms
- **E** aos 600 ms volta a 1 sozinha, cobrando 1 ponto de matéria

### US-062 — C4 que empurra, fere quem acionou, ilumina e solta partículas

Como jogador, quero que o C4 empurre quem sobrevive, fira quem o acionou,
ilumine onde estoura e solte partículas, para a explosão ter impacto e risco.

#### AC-201 — Quem sobrevive no raio é empurrado 3 células para longe

- **Dado** um C4 plantado e um inimigo com 100 de vida a 2 blocos dele, à direita, com caminho livre
- **Quando** o dono detona (tecla F)
- **Então** o inimigo fica com 20 de vida e é empurrado 3 células para a direita (fica a 5 blocos do C4)
- **E** um inimigo que morreu com a explosão fica na lápide onde caiu, sem ser empurrado, e depois renasce na base (tela de morte, e92d4cc)

#### AC-202 — Quem acionou o C4 também se fere; aliados são só empurrados

- **Dado** um C4 plantado, o dono a 2 blocos à esquerda dele e um aliado a 1 bloco acima, com uma parede 2 células acima do aliado (os dois com 100 de vida)
- **Quando** o dono detona
- **Então** o dono fica com 20 de vida (80 de dano, como um inimigo a 2 blocos) e é empurrado 3 células para a esquerda
- **E** o aliado não perde vida e é empurrado para cima só até a célula antes da parede

#### AC-203 — Dono colado ou em cima do C4 morre na explosão
<!-- Alterado por be54-saque-lapide: ao morrer, os itens e metade da matéria ficam na lápide (era "renasce mantendo armas e matéria") -->

- **Dado** o dono parado em cima do próprio C4 (ou a 1 bloco dele), com armas e pontos de matéria
- **Quando** ele detona
- **Então** ele leva 100 de dano e fica na lápide onde caiu, sem ser empurrado
- **E** depois renasce na base com 100 de vida, só com o soco e metade da matéria; as armas e a outra metade ficam na lápide (tela de morte, e92d4cc; be54)

#### AC-204 — A explosão ilumina onde estourou

- **Dado** um observador com linha de visão até um C4, mas a 9 células dele (fora das 7 de visão), e um inimigo escondido a 1 bloco do C4
- **Quando** o C4 explode
- **Então** a view do observador mostra a explosão, as células do raio dela (mais 1) como iluminadas e quem estiver nelas
- **E** 600 ms depois as células voltam a ficar escuras

#### AC-205 — A explosão solta mais partículas, com fagulhas e pedras

- **Dado** um jogador que enxerga um C4 explodir com raio 2
- **Quando** a tela desenha a explosão
- **Então** aparecem pelo menos 40 partículas espalhando a partir da célula: fogo, fumaça e pedrinhas
- **E** o clarão e as partículas somem sozinhos em menos de 1 segundo

## Fora de escopo

- Preços da loja e armas criadas por IA (continuam como estão).
- Empurrão por armas que não sejam o C4.
- Animação própria do empurrão do C4 (o boneco desliza como no movimento normal).
- Luz de outras fontes (tochas, magia): só bala, flecha e explosão de C4.
- Captura da bandeira e placar.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-106 | Todo projétil (bala, flecha e projéteis das armas da IA) ilumina as células a até 1 célula dele (quadrado 3×3) e o rastro das até 3 células que acabou de percorrer | aberta | — |
| ASM-107 | Célula iluminada é visível para qualquer jogador com linha de visão até ela (sem parede no meio), mesmo além das 7 células, desde que caiba na janela da tela | confirmada | Usuário escolheu "Quem tem linha de visão" em 2026-11-28 |
| ASM-108 | A faixa de dano do dash da Espada é a célula da frente e as duas vizinhas perpendiculares à direção do dash (também na diagonal); cada inimigo nelas leva 10 | aberta | — |
| ASM-109 | A Espada segue com o mesmo dano em parede: a parede da frente racha e quebra no segundo golpe | aberta | — |
| ASM-110 | Área da Picareta: mira presa a 8 direções; reta = 4 de profundidade × 4 de largura começando na célula colada, deslocada meia célula para o lado horário da mira (de 1 à esquerda até 2 à direita de quem olha); diagonal = quadrado 4×4 do canto | aberta | — |
| ASM-111 | O golpe automático (andar contra a parede) com a Picareta quebra a mesma área de 4×4 na direção do passo | aberta | — |
| ASM-112 | A Picareta mantém o intervalo de 500 ms e o golpe acontece mesmo sem parede colada (se não houver parede, não quebra nada) | aberta | — |
| ASM-113 | Segurar o botão do mouse repete o ataque como segurar o Espaço, com qualquer arma; o servidor segue decidindo o ritmo de cada uma | aberta | — |
| ASM-114 | A recarga da Pistola (R) continua cobrando 2 pontos de matéria, enche a carga na hora e trava o disparo por 600 ms | aberta | — |
| ASM-115 | Empurrão do C4: direção do centro até o jogador, presa a 8 direções; quem está no centro vai na direção da mira; 3 células, parando antes de parede, rocha, bandeira ou jogador, sem passar espremido pela quina na diagonal | aberta | Quem e quanto: usuário escolheu "Todos no raio, 3 células" em 2026-11-28; falta confirmar direção e parada |
| ASM-116 | A explosão ilumina as células a até raio + 1 do centro pelos mesmos 600 ms em que ela fica na caverna | aberta | — |
| ASM-120 | A explosão fere quem acionou pela mesma tabela de distância dos inimigos (colado = 100, morre); aliados continuam sem dano | aberta | Usuário pediu em 2026-11-28 "a explosão deve dar dano em quem acionou"; aliados sem dano é palpite |
| ASM-117 | Os números novos da Espada, Picareta, Pistola e Arco substituem os da be16; os critérios de aceite da be16 com números antigos (AC-174, AC-177 e AC-184) são reescritos para não mentir | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-049 | Quem enxerga as células iluminadas pelo tiro? | respondida | Quem tem linha de visão até elas, mesmo além do raio (2026-11-28) |
| Q-050 | Quem o C4 empurra e quanto? | respondida | Todos no raio que sobrevivem (inimigos, aliados e o dono), 3 células (2026-11-28) |
| Q-051 | A Picareta fere inimigos dentro da área de 4×4? | respondida | Não: só tira 15 de quem ela bate de frente; quebrar paredes não fere ninguém (2026-11-28) |
| Q-053 | A explosão do C4 fere quem acionou? | respondida | Sim, pedido do usuário em 2026-11-28 (substitui a regra da be16, ASM-097, para o dono) |
| Q-054 | O atirador pode perder de vista o próprio tiro na sombra? | respondida | Não: "estou perdendo meu tiro na sombra, isso não deve acontecer" (usuário, 2026-11-28). Só a bala aparece; as células atrás de parede continuam escondidas |
| Q-052 | Quantos pontos de matéria a Picareta dá quebrando 16 paredes? | respondida | No máximo 4 por golpe (2026-11-28) |
