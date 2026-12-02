# Spec: Interface em tela cheia da caverna

> feature: be09-interface-caverna
> status: rascunho

## Contexto

Hoje a caverna é uma grade de quadrados coloridos numa coluna estreita, com o
painel, a barra de armas e a forja empilhados por cima e por baixo dela. O
jogador não sente que está numa caverna mágica, e a visão termina num preto
duro. Esta feature leva o jogo para a tela cheia, no estilo de pixel art de
caverna roxa das referências visuais: chão com pedrinhas, paredes de pedra com
profundidade, bases e bandeiras dos times, boneco animado com círculo mágico,
luz que respeita as paredes e um HUD compacto em cima e embaixo. As regras de
jogo não mudam, exceto o raio máximo de visão (servidor).

Referências visuais: tela do jogo e folha de assets enviadas pelo usuário em
2026-11-28.

## Histórias

### US-027 — Jogar em tela cheia

Como jogador, quero que o jogo ocupe a tela toda com o mapa em destaque e os
controles nas bordas, para me concentrar na caverna.

#### AC-088 — O jogo ocupa a tela toda, sem rolagem

- **Dado** um jogador na caverna
- **Quando** a tela é exibida em 1920 × 1080, 1280 × 720 ou 390 × 844 (celular)
- **Então** o jogo ocupa 100% da largura e da altura da janela
- **E** a página não tem barra de rolagem, nem horizontal nem vertical

#### AC-089 — O mapa é o maior elemento, inteiro e sem distorção

- **Dado** um jogador na caverna em 1920 × 1080
- **Quando** a tela é exibida
- **Então** as 21 × 15 células aparecem inteiras, quadradas e centralizadas
- **E** a janela ocupa a maior área da tela (pelo menos metade dela)
- **E** o desenho da caverna se estende até as quatro bordas da tela, inclusive por trás dos HUDs: em volta da janela continua a área já explorada, em penumbra, e o que nunca foi visto fica escuro, sem moldura

#### AC-090 — HUD superior compacto

- **Dado** um jogador com 3 pontos de matéria
- **Quando** a tela é exibida
- **Então** o topo mostra o ícone de matéria, "Pontos de matéria: 3" e o botão do menu (com "Trocar de time" dentro) numa única faixa (be44: a seta para a bandeira inimiga saiu do jogo)
- **E** essa faixa tem no máximo 64 px de altura, tem fundo translúcido (a caverna aparece por trás) e não cobre nenhuma célula da janela 21 × 15

#### AC-091 — HUD inferior com barra de armas e forja, também no celular

- **Dado** um jogador na caverna
- **Quando** a tela é exibida em 1920 × 1080 ou em 390 × 844
- **Então** a barra de armas e a forja aparecem abaixo da caverna, inteiras e clicáveis
- **E** nenhuma delas cobre células da caverna (no celular a forja vai para a linha de baixo)

#### AC-092 — Respeita a área segura do celular

- **Dado** um celular com entalhe ou barra de gestos
- **Quando** a página é aberta
- **Então** a página declara `viewport-fit=cover`
- **E** o HUD superior e o inferior recuam pelo tamanho da área segura (`env(safe-area-inset-*)`)

### US-028 — Andar numa caverna de pedra

Como jogador, quero ver chão e paredes de pedra com textura e profundidade,
para distinguir com clareza onde posso andar e o que preciso quebrar.

#### AC-093 — Chão roxo com pedrinhas que não mudam de lugar

- **Dado** um jogador vendo células de caminho
- **Quando** a caverna é exibida
- **Então** o chão aparece roxo escuro com textura discreta e algumas células têm pedrinhas de tamanhos e agrupamentos diferentes (entre 5% e 17,5% das células de chão; metade dos enfeites desde 19ba255)
- **E** a mesma célula do mapa mostra sempre as mesmas pedrinhas, inclusive depois que o jogador anda
- **E** o chão não tem cristais nem tochas, só pedrinhas

#### AC-094 — Paredes com blocos, contorno e profundidade

- **Dado** um jogador vendo paredes
- **Quando** a caverna é exibida
- **Então** cada parede aparece como blocos de pedra com contorno escuro e face de cima mais clara
- **E** a parede que tem chão logo abaixo mostra a face da frente, mais escura, dando profundidade
- **E** paredes vizinhas variam um pouco de tom, sempre do mesmo jeito para a mesma célula
- **E** a rocha da borda do mapa aparece mais escura que as paredes comuns

### US-029 — Reconhecer as bases e as bandeiras

Como jogador, quero ver as bandeiras como objetos do jogo, cada uma com a cor
e a base do seu time, para saber onde defender e onde atacar.

#### AC-095 — Bandeira azul e vermelha, com a mesma base de pedra

- **Dado** um jogador que enxerga a bandeira do seu time
- **Quando** a caverna é exibida
- **Então** a bandeira aparece como um objeto: mastro, pano na cor do time com o mesmo losango claro, pedestal de pedra, círculo de runas e luz discreta na cor do time
- **E** a bandeira azul e a vermelha têm exatamente as mesmas partes, só mudando a cor

#### AC-096 — A bandeira só aparece dentro da visão

- **Dado** um jogador que viu a bandeira do seu time
- **Quando** ele se afasta e a bandeira sai do campo de visão
- **Então** a bandeira deixa de aparecer, e no lugar dela, na área explorada, fica só o pedestal de pedra

### US-030 — Enxergar com luz e sombra

Como jogador, quero uma luz ao meu redor que pare nas paredes e lembre por onde
já passei, para explorar a caverna sem ver através da pedra.

#### AC-097 — Raio máximo de visão de 7 células

- **Dado** um jogador em campo aberto
- **Quando** o servidor monta a tela dele
- **Então** ele recebe as células a até 7 células de distância (em linha reta, do centro dele) que nenhuma parede esconde
- **E** as células mais longe que 7, mesmo dentro da janela 21 × 15, chegam escondidas
- **E** outro jogador a mais de 7 células não aparece na tela dele

#### AC-098 — Luz suave que acompanha o jogador

- **Dado** um jogador na caverna
- **Quando** a caverna é exibida e quando ele anda
- **Então** as células à vista ficam iluminadas, mais claras perto dele e mais escuras perto do limite da visão
- **E** a passagem da luz para a sombra é suave (borda desfocada), não um degrau
- **E** o HUD superior e o inferior ficam fora da sombra, sempre nítidos

#### AC-099 — Área explorada em penumbra, desconhecida em preto

- **Dado** um jogador que viu uma parede
- **Quando** ele se afasta e essa parede sai do campo de visão, mas continua na janela
- **Então** ela continua desenhada em penumbra (área explorada)
- **E** células que ele nunca viu ficam pretas (área desconhecida)
- **E** na área explorada não aparecem jogadores

### US-031 — Ver o boneco se mexer

Como jogador, quero um boneco de pixel art que mexe braços, pernas e corpo,
para o personagem parecer vivo.

#### AC-100 — Andando, braços e pernas se mexem

<!-- Refina AC-039 de be04-animacoes-boneco: antes só pernas e corpo. -->

- **Dado** um jogador parado
- **Quando** ele anda
- **Então** as duas pernas alternam, os dois braços balançam e o corpo sobe e desce enquanto ele anda
- **E** andando para a esquerda ou a direita o balanço é de perfil (para frente e para trás); para cima ou para baixo, de frente

#### AC-101 — Parado, o boneco respira

- **Dado** um jogador que não anda nem bate há mais de 250 ms
- **Quando** a caverna é exibida
- **Então** o corpo do boneco faz uma respiração lenta (animação de idle) e braços e pernas ficam parados

#### AC-102 — Círculo mágico sob o boneco e nome legível

- **Dado** dois jogadores que se enxergam
- **Quando** a caverna é exibida
- **Então** sob cada boneco aparece um círculo mágico de runas na cor do time dele, girando devagar
- **E** o próprio boneco tem também uma pequena luz roxa ao redor
- **E** o nome de cada jogador fica acima do boneco num pequeno painel escuro

### US-032 — Escolher e criar armas pelo HUD

Como jogador, quero uma barra de armas e uma forja claras e com estados
visíveis, para saber sempre o que tenho na mão e o que aconteceu com o pedido.

#### AC-103 — Barra de 9 espaços: dourado no selecionado, "+" no vazio

- **Dado** um jogador com o soco no espaço 1, selecionado, e os outros vazios
- **Quando** a barra é exibida
- **Então** aparecem 9 espaços numerados de 1 a 9
- **E** o espaço 1 tem borda dourada e mostra o ícone e o nome "soco"
- **E** os espaços vazios mostram um ícone de "+"
- **E** apertar 2 move o destaque dourado para o espaço 2

#### AC-104 — Erro e carregamento da forja não mexem no layout

- **Dado** um jogador com a forja exibida
- **Quando** o pedido está carregando e depois falha
- **Então** enquanto carrega só a barra de carregamento aparece (revisto na be10, AC-107)
- **E** o erro aparece numa área de mensagem fixa, abaixo do campo, sem mudar a posição da barra de armas, do campo nem do botão

#### AC-105 — Sucesso da forja mostra o custo

- **Dado** um jogador que pediu uma arma
- **Quando** a IA cria a arma
- **Então** o cartão de revelação mostra o nome e "custa <preço> pontos de matéria" (revisto na be10, AC-109)

#### AC-106 — Controles com estados visuais claros

- **Dado** os botões "Trocar de time" e "Criar arma"
- **Quando** o mouse passa por cima, o botão é pressionado ou está desativado
- **Então** cada estado tem uma aparência diferente: por cima clareia, pressionado afunda, desativado fica apagado e com cursor de bloqueio

## Fora de escopo

- Capturar, carregar e levar a bandeira até a própria base (feature futura; as bandeiras já viram objetos para isso).
- Mudar o tamanho da janela de visão (continua 21 × 15) ou qualquer outra regra de jogo além do raio de visão.
- Imagens PNG/spritesheets: toda a arte é desenhada em SVG/CSS.
- Redesenhar as telas de entrada e de escolha de time (só ganham o fundo escuro).
- Deslize dos outros jogadores entre células (continua como no be04).
- Sons e `prefers-reduced-motion`.
- Fidelidade fina à referência: é conferida pelo usuário com capturas de tela, não por teste.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-058 | A arte (tiles, pedras, bases, bandeiras, boneco, ícones) é redesenhada em SVG/CSS seguindo a paleta das referências; nada é recortado das imagens | confirmada | Usuário escolheu "SVG/CSS no código" em 2026-11-28 |
| ASM-059 | A janela continua 21 × 15 e cabe inteira na área entre os HUDs; o desenho da caverna se estende até as bordas da tela (área explorada em penumbra, desconhecida escura) e os HUDs ficam translúcidos por cima | confirmada | Usuário: "mantém o mesmo tamanho de quadrados que serão vistos, porém o canvas deve se espalhar pela tela toda" e, depois, "quero que o canva ocupe a tela inteira" em 2026-11-28 |
| ASM-060 | Raio de visão de 7 células (distância euclidiana do centro do jogador), calculado no servidor, somado ao bloqueio por paredes que já existe | confirmada | Usuário escolheu 7 células em 2026-11-28 |
| ASM-061 | A memória da área explorada fica só no navegador do jogador (some ao recarregar) e mostra cada célula como ela estava da última vez que foi vista | confirmada | Usuário escolheu "Só no navegador" em 2026-11-28 |
| ASM-062 | O círculo mágico fica sob todos os bonecos, sempre na cor do time de cada um (inclusive o próprio) | confirmada | Usuário escolheu "Cor do time em todos" em 2026-11-28 |
| ASM-063 | A mensagem de sucesso da forja é "<nome> criada — custa <preço> pontos de matéria", mesmo quando a arma ainda vai ser construída | confirmada | Usuário confirmou em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-038 | Como desenhar a arte? | respondida | Em SVG/CSS no código, seguindo as referências |
| Q-039 | Tela cheia muda quantas células se vê? | respondida | Não: 21 × 15 inteiras; o desenho da caverna ocupa a tela inteira, por trás dos HUDs |
| Q-040 | O que o campo de visão ganha? | respondida | Raio de 7 células, borda suave e área já explorada |
| Q-041 | As bandeiras ficam interativas agora? | respondida | São objetos do jogo; a captura (pegar e levar à base) vem numa feature futura |
