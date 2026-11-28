# Spec: Desempenho da caverna e sombra liga/desliga

> feature: be13-desempenho-sombra
> status: rascunho

## Contexto

Depois de andar um pouco pela caverna, o jogo trava e fica pouco fluido.

**Causa (medida).** A caverna desenha, além da janela de visão 21 × 15, todas
as células lembradas em volta (até ~2.600 blocos, cada um um SVG com 5 a 20
retângulos). Esse desenho é refeito **inteiro** a cada mudança de mira — ou
seja, a cada movimento do mouse — e a cada view que chega do servidor (o
próprio passo, outro jogador andando, um projétil voando). Quanto mais o
jogador explora, mais blocos lembrados, mais lento cada redesenho. Medição no
ambiente de teste (jsdom) com só ~500 células lembradas na tela: **169 ms por
mudança de mira**, com 12 mil elementos na página. Com a sombra ligada, o
desfoque da camada de luz ainda é recalculado a cada redesenho.

**Soluções estudadas.**

| Opção | Ganho | Custo | Decisão |
|---|---|---|---|
| Separar a mira do resto do desenho (a mira muda sem redesenhar a caverna) | alto: o mouse para de travar | baixo | **fazer** |
| Memorizar cada bloco pelo que ele mostra (tipo, posição no mapa, bordas, rachadura) | alto: passo e views redesenham só o que mudou | baixo | **fazer** |
| Memória da área explorada não se copia quando a view não traz célula nova | médio | baixo | **fazer** |
| Avisar o navegador que o mundo desliza (`will-change: transform`) | médio no passo | trivial | **fazer** |
| Sombra liga/desliga (sem desfoque, sem camada de luz) | médio, e é escolha do jogador | baixo | **fazer** (pedido) |
| Desenhar a caverna num `<canvas>` em vez de SVG por bloco | muito alto | alto: reescreve toda a arte e os testes que olham o DOM | fora de escopo — próximo passo se ainda travar |
| Diminuir a margem de memória desenhada fora da janela | médio | muda o visual nas bordas da tela | não agora |

## Histórias

### US-041 — Jogar sem travar depois de explorar a caverna

Como jogador, quero que mexer a mira, andar e ver os outros se moverem continue
fluido mesmo depois de explorar bastante, para que o jogo não trave no meio da
partida.

#### AC-129 — Mexer a mira não redesenha a caverna

- **Dado** um jogador que já explorou uma área grande (mais de 400 células lembradas na tela)
- **Quando** ele mexe a mira 20 vezes
- **Então** nenhum bloco da caverna é desenhado de novo — só a mira gira

#### AC-130 — Dar um passo redesenha só a janela de visão

- **Dado** um jogador com mais de 400 células lembradas na tela
- **Quando** ele dá um passo
- **Então** as células lembradas que continuam na tela não são desenhadas de novo (no máximo 400 blocos redesenhados: a janela 21 × 15 e as células que entram ou saem dela)

#### AC-131 — Outro jogador andando não redesenha a caverna

- **Dado** um jogador parado com mais de 400 células lembradas na tela
- **Quando** chega uma view nova em que só outro jogador mudou de lugar
- **Então** nenhum bloco da caverna é desenhado de novo

### US-042 — Ligar e desligar a sombra da visão

Como jogador, quero ligar e desligar a sombra da visão, para jogar com a tela
toda clara (e mais leve) quando eu preferir.

#### AC-132 — O botão do HUD de cima desliga a sombra

- **Dado** a caverna com a sombra ligada (o padrão)
- **Quando** o jogador clica no botão "Sombra" do HUD de cima
- **Então** a camada de luz some, as células lembradas ficam com brilho pleno
- **E** o botão mostra que a sombra está desligada (`aria-pressed="false"`)

#### AC-133 — Clicar de novo religa a sombra

- **Dado** a sombra desligada
- **Quando** o jogador clica no botão "Sombra" de novo
- **Então** a camada de luz volta e o botão mostra que a sombra está ligada (`aria-pressed="true"`)
- **E** o botão não fica com o foco, então o Espaço do jogo não o aciona de novo

#### AC-134 — A escolha da sombra fica salva no navegador

- **Dado** que o jogador desligou a sombra
- **Quando** ele recarrega a página
- **Então** a sombra continua desligada

#### AC-135 — Sombra desligada não revela o que o jogador não vê

- **Dado** a sombra desligada
- **Quando** a caverna é desenhada
- **Então** as células que o servidor não mandou e que o jogador nunca viu continuam pretas, sem bloco nem jogador

## Fora de escopo

- Trocar o desenho da caverna para `<canvas>`/WebGL (registrado acima como próximo passo).
- Mudar o raio de visão, a regra de quem vê o quê (servidor) ou o ritmo dos ticks.
- Diminuir a margem de células lembradas desenhadas fora da janela.

## Suposições

<!-- O que estamos ASSUMINDO sem confirmação. Status: aberta | confirmada | invalidada -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-078 | A causa principal do travamento é redesenhar todos os blocos lembrados a cada mudança de mira e a cada view | confirmada | medido: 169 ms por mudança de mira com ~500 células lembradas (jsdom) |
| ASM-079 | Com os blocos memorizados e a mira separada, o jogo fica fluido no navegador real sem precisar de canvas | aberta | — |

## Perguntas em aberto

<!-- O que ainda não sabemos. Status: aberta | respondida -->

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-045 | Com a sombra desligada, o que some? | respondida | Toda a escuridão: a luz em volta do jogador e a penumbra das células lembradas. O que o servidor esconde continua preto. |
| Q-046 | Onde fica o botão e a escolha é lembrada? | respondida | No HUD de cima, salvo no navegador (localStorage) |
