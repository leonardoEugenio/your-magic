# Spec: Mapa em zonas (base roxa, terra de ninguém, material industrial)

> feature: be19-mapa-zonas
> status: rascunho

## Contexto

Hoje o mapa (100 × 60) é todo de parede roxa com bolsões pequenos espalhados
por igual. Nada separa a base do meio do mapa, e não há motivo para sair de
casa a não ser a bandeira. Esta feature divide o mapa em **zonas**: a base de
cada time fica roxa (fácil de cavar, com cavernas mais largas perto do
spawn), e o meio vira a **terra de ninguém**, de **bloco escuro** e mais duro.
Entra também o **material industrial**: um minério raro (mais raro na base do
que no meio) e uma **mineradora** na terra de ninguém que o junta sozinha,
protegida por **minas terrestres** escondidas. O material industrial é o
recurso das construções futuras (drills automáticas, metralhadoras e
bazucas); nesta feature ele só é coletado e aparece na tela.

### Zonas e blocos

<!-- Alterado por be21-golpe-no-bloco: a coluna da Picareta passou de "1, área 2×2" para "2, um bloco"; o bloco escuro cai no 3º golpe (AC deste arquivo, linha "com a Picareta (dano 2)"). -->

| Bloco | Onde | Vida | Soco (1) | Picareta (2, um bloco) | Dá ao quebrar |
|---|---|---|---|---|---|
| Parede roxa `#` | base (50 colunas de cada lado) | 2 | 2 golpes | 1 golpe | 1 de matéria |
| Bloco escuro `D` | terra de ninguém (colunas do meio) | 5 | 5 golpes | 3 golpes | 1 de matéria |
| Minério industrial `i` | nas duas zonas (raro) | a do bloco da zona | — | — | 1 de material industrial |
| Mineradora `M` | 1 por mapa, na terra de ninguém | não quebra | — | — | junta material industrial |
| Mina terrestre `m` | em volta da mineradora | 5 | — | — | explode |

## Histórias

### US-064 — Mapa dividido em base e terra de ninguém

Como jogador, quero que a minha base seja de parede roxa e o meio do mapa
seja de um bloco mais duro, para que cavar perto de casa seja rápido e
atravessar até a bandeira inimiga custe esforço.

#### AC-226 — O mapa cresce para caber as duas bases e o meio

- **Dado** um mapa gerado com qualquer semente
- **Quando** o servidor cria a caverna
- **Então** o mapa tem 160 × 60 células, com a bandeira vermelha em (5, 30) e a azul em (154, 30)
- **E** a borda continua sendo de rocha que não quebra

#### AC-211 — A base é roxa e o meio é escuro

- **Dado** um mapa gerado
- **Quando** se olha cada parede fora da borda
- **Então** toda parede nas colunas 1 a 50 e 109 a 158 é roxa (ou minério industrial)
- **E** toda parede nas colunas 51 a 108 é bloco escuro (ou minério, mineradora ou mina)

#### AC-212 — O bloco escuro aguenta 5 socos ou 3 golpes de Picareta

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): o bloco escuro passou a dar 2 de matéria (era 1). -->

<!-- Alterado depois do merge: a Picareta voltou a bater com a força do soco (1 de dano), numa área de 2×2 (ASM-130). -->
<!-- Alterado por be21-golpe-no-bloco: a Picareta quebra um bloco por golpe (o da frente), como o soco, com o dobro do dano (2). -->

- **Dado** um jogador colado num bloco escuro
- **Quando** ele dá 4 socos no bloco
- **Então** o bloco continua de pé (rachado)
- **E** o 5º soco quebra o bloco e dá 2 pontos de matéria
- **E** com a Picareta (dano 2) o bloco escuro cai no 3º golpe e a parede roxa no 1º, um bloco por golpe

#### AC-213 — Cavernas mais largas perto do spawn

- **Dado** um mapa gerado
- **Quando** se medem os bolsões (cavernas) de caminho
- **Então** os bolsões a até 20 células de uma bandeira têm de 8 a 16 células
- **E** os bolsões mais longe continuam com 2 a 6 células

#### AC-214 — O bloco escuro tem cara própria na tela

- **Dado** uma view com uma parede roxa e um bloco escuro visíveis
- **Quando** a tela desenha as duas células
- **Então** o bloco escuro é desenhado com uma paleta própria, mais escura que a da parede roxa e diferente da rocha da borda

### US-065 — Coletar material industrial

Como jogador, quero encontrar e minerar material industrial, para depois
construir drills automáticas, metralhadoras e bazucas.

#### AC-215 — O minério industrial é raro na base e menos raro no meio

- **Dado** 20 mapas gerados com sementes diferentes
- **Quando** se conta o minério industrial em cada zona
- **Então** na base, em média, de 0,2% a 4% das paredes são minério (o teto subiu de 1% para 4% no be50, a pedido do usuário)
- **E** na terra de ninguém, em média, de 1% a 8% das paredes são minério (o teto subiu de 4% para 8% no be50)
- **E** a proporção na terra de ninguém é maior que na base

#### AC-216 — Quebrar o minério dá material industrial

- **Dado** um jogador colado num minério industrial da terra de ninguém
- **Quando** ele quebra o minério (5 socos, como o bloco da zona)
- **Então** o saldo de material industrial dele sobe 1
- **E** os pontos de matéria dele não mudam

#### AC-217 — A tela mostra o saldo de material industrial

- **Dado** um jogador com 3 de material industrial
- **Quando** a tela mostra a barra de status
- **Então** aparece "3 de material industrial" junto dos pontos de matéria
- **E** o saldo continua o mesmo depois de morrer ou trocar de time

#### AC-218 — O minério é diferente das outras paredes na tela

- **Dado** uma view com um minério industrial visível
- **Quando** a tela desenha a célula
- **Então** ela aparece como pedra com veios metálicos, diferente da parede da zona

### US-066 — Mineradora na terra de ninguém

Como jogador, quero uma mineradora no meio do mapa que junta material
industrial sozinha, para ter um ponto valioso a disputar com o outro time.

#### AC-219 — Uma mineradora por mapa, na terra de ninguém

- **Dado** um mapa gerado com qualquer semente
- **Quando** se procura a mineradora
- **Então** há exatamente 1 mineradora de 2 × 2 células, com o canto nas colunas 61 a 98 (a pelo menos 10 células das bases), no meio de um ferro-velho aberto de 8 × 8 (510de63, 8f59b7f)
- **E** pelo menos uma célula vizinha a ela é caminho

#### AC-220 — A mineradora só trabalha com a bateria

<!-- 510de63: a mineradora só liga com a bateria encaixada. be51: a entrega de 1 minério a cada 5 s saiu;
     o prêmio vem de uma vez no fim do evento de permanência (be51-evento-mineradora, AC-494 e AC-495). -->

- **Dado** uma mineradora sem bateria, ou com a bateria encaixada e um jogador no ferro-velho
- **Quando** passa o tempo
- **Então** sem bateria ela não dá nada a ninguém
- **E** com bateria ela não entrega minério aos poucos (o prêmio é do evento do be51)

#### AC-221 — A mineradora não quebra nem deixa passar

- **Dado** um jogador colado na mineradora
- **Quando** ele anda contra ela ou bate nela com qualquer arma (soco, Picareta, tiro, C4)
- **Então** a mineradora continua de pé e o jogador não atravessa

#### AC-222 — A mineradora tem desenho próprio

- **Dado** uma view com a mineradora visível
- **Quando** a tela desenha a célula
- **Então** ela aparece como uma máquina, diferente de parede, rocha e minério

### US-067 — Minas terrestres em volta da mineradora

Como jogador, quero que a mineradora seja protegida por minas escondidas, para
que cavar até ela seja arriscado.

#### AC-223 — Minas escondidas perto da mineradora

- **Dado** um mapa gerado com qualquer semente
- **Quando** se procuram as minas terrestres
- **Então** há 4 minas, todas no lugar de bloco escuro na faixa de 2 células em volta do ferro-velho (fora dele)

#### AC-224 — A mina parece um bloco escuro para o jogador

- **Dado** um jogador que enxerga uma mina terrestre
- **Quando** o servidor monta a view dele
- **Então** a célula da mina vem igual à de um bloco escuro (`D`), sem nenhum dado que a diferencie
- **E** a mina tem a mesma vida do bloco escuro (5)

#### AC-225 — Minerar a mina explode

- **Dado** um jogador colado numa mina terrestre, com outro jogador (de qualquer time) a 2 células dela e um terceiro a 4 células
- **Quando** o primeiro quebra a mina
- **Então** a mina explode: o primeiro e o segundo jogador morrem e ficam na lápide onde caíram (tela de morte, e92d4cc)
- **E** o terceiro não leva dano
- **E** as paredes quebráveis a até 2 células da mina quebram, sem dar matéria a ninguém
- **E** a explosão aparece na tela como a do C4

## Fora de escopo

- Drills automáticas, metralhadoras e bazucas: terão especificação própria.
- Detector de explosivos (mostrar minas): feature futura.
- Gastar material industrial em qualquer coisa.
- Mudar o tamanho das bases de spawn (5 × 5) e a regra da bandeira.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-121 | A zona roxa tem 50 colunas de cada lado e a altura inteira do mapa (60), e a terra de ninguém tem 58 colunas no meio, por isso o mapa fica com 160 × 60 | confirmada | Confirmado pelo dono do produto |
| ASM-122 | As bandeiras continuam a 5 células da borda (x = 5 e x = 154, y = 30) | confirmada | Confirmado pelo dono do produto |
| ASM-123 | "Cavernas mais largas perto do spawn" quer dizer bolsões de 8 a 16 células a até 20 células da bandeira | confirmada | Confirmado pelo dono do produto |
| ASM-124 | A Picareta passa a tirar 3 de parede (antes era 2) para o bloco escuro cair em 2 golpes; as outras armas não mudam | invalidada | Trocado pelo dono do produto: Picareta com dano 1 e área 2×2 (ASM-130) |
| ASM-125 | O minério tem a vida do bloco da zona em que está (2 na base, 5 no meio) e não dá matéria, só material industrial | confirmada | Confirmado pelo dono do produto |
| ASM-126 | A mineradora junta 1 a cada 10 segundos, guarda até 5, e quem fica em célula vizinha a ela (encostado) leva tudo | confirmada | Confirmado pelo dono do produto |
| ASM-127 | São 4 minas, a até 3 células da mineradora. A explosão tem raio de 2, mata quem estiver dentro (de qualquer time, inclusive quem minerou) e quebra paredes sem dar matéria | confirmada | Confirmado pelo dono do produto |
| ASM-128 | O mapa maior (160 × 60) não pesa na tela nem na rede, porque a view continua mandando só a janela e a visão | confirmada | Confirmado pelo dono do produto |
| ASM-130 | "Quebrar 2 unidades quadradas respeitando a resistência da mão" = área 2×2 à frente (reta: as 2 colunas à frente, na linha do jogador e na de baixo; diagonal: o quadrado do canto) e dano 1 em cada bloco, igual ao soco | aberta | — |
| ASM-129 | O saldo de material industrial fica com o jogador ao morrer e ao trocar de time, como os pontos de matéria. Nota histórica: hoje, ao morrer, vale a regra de saque da sala (be56); no padrão, metade do industrial vai para a lápide | confirmada | Confirmado pelo dono do produto |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-054 | Como resolver 5 socos e 2 golpes de Picareta se a Picareta tirava 2? | respondida | Vida 5 e a Picareta passa a tirar 3 |
| Q-055 | Qual o tamanho da zona roxa? | respondida | 50 de cada lado, e o mapa cresce para caber |
| Q-056 | Como se coleta o material industrial? | respondida | Minério (quebrar dá 1) e mineradora que junta com o tempo e entrega a quem encosta |
| Q-057 | As drills, metralhadoras e bazucas entram agora? | respondida | Não: ficam para uma próxima feature |
| Q-058 | As minas ficam invisíveis e explodem ao minerar? Tem detector? | respondida | Sim, ficam invisíveis e explodem ao minerar. O detector de explosivos vem no futuro |
