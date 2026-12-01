# Spec: Mapa da caverna

> feature: be02-mapa-caverna
> status: auditada

## Contexto

O jogador precisa de um campo de batalha: uma caverna quadriculada, quase toda
feita de paredes, que ele quebra a socos para abrir caminho até a bandeira
inimiga. Cada parede quebrada vale um ponto de matéria, uma seta sempre indica
onde está a bandeira inimiga e o jogador só enxerga o que está ao seu redor e
não é bloqueado por paredes. O mapa é gerado pelo servidor, que é a autoridade
de tudo o que acontece nele.

## Histórias

### US-004 — Entrar na caverna

Como jogador com time, quero entrar direto na caverna, na base do meu time,
para começar a cavar até a bandeira inimiga.

#### AC-009 — Escolher o time leva o jogador para a base do time

- **Dado** um jogador na sala, sem time
- **Quando** ele escolhe o time Vermelho
- **Então** ele vê a caverna, com ele mesmo dentro da base do time Vermelho e a bandeira vermelha a seu lado

#### AC-010 — Mapa tem 160 × 60 células com bandeiras em lados opostos

<!-- Alterado por be19-mapa-zonas: o mapa cresceu de 100 × 60 para 160 × 60 (ASM-121), e "parede" inclui os blocos novos (bloco escuro, minério, mina e mineradora). -->

- **Dado** um mapa recém-gerado
- **Quando** o mapa é inspecionado
- **Então** ele tem 160 colunas e 60 linhas, cercado por uma borda de rocha que não quebra
- **E** a bandeira vermelha fica no lado esquerdo e a azul no lado direito, cada uma no centro de uma área aberta de 5 × 5
- **E** o resto do mapa é feito de paredes (de qualquer tipo), exceto pelos buracos

#### AC-011 — Buracos raros em pequenas cavernas

<!-- Alterado por be19-mapa-zonas: a até 20 células de uma bandeira os bolsões são maiores (8 a 16 células, AC-213); longe delas continuam de 2 a 6. -->

- **Dado** um mapa recém-gerado
- **Quando** contamos as células vazias fora das bases
- **Então** elas somam entre 3% e 7% do mapa, agrupadas em bolsões de 2 a 6 células longe das bandeiras (perto delas, de 2 a 16)
- **E** nenhum bolsão encosta numa base (a base é sempre cercada de paredes)
- **E** o mesmo número de semente gera exatamente o mesmo mapa

#### AC-022 — Trocar de time leva o jogador para a outra base

- **Dado** um jogador do time Vermelho com 3 pontos de matéria
- **Quando** ele troca para o time Azul
- **Então** ele reaparece na base azul
- **E** continua com 3 pontos de matéria

#### AC-023 — Caverna vazia ganha um mapa novo

- **Dado** uma caverna com paredes quebradas e um único jogador com time
- **Quando** esse jogador sai da sala
- **Então** o próximo jogador que entrar na caverna encontra um mapa novo, sem as paredes quebradas antes

### US-005 — Andar e quebrar paredes

Como jogador na caverna, quero andar e quebrar paredes com socos, para abrir
caminho e juntar pontos de matéria.

#### AC-012 — Andar para uma célula vazia

<!-- Movimento livre (d5c249f): cada passo anda 1/4 de célula, a 5 células por segundo. -->

- **Dado** um jogador na caverna com uma célula vazia à sua direita
- **Quando** ele aperta D (ou a seta para a direita)
- **Então** ele anda até a célula à direita (4 passos de 1/4 de célula)
- **E** W/↑, A/← e S/↓ movem para cima, esquerda e baixo do mesmo jeito

#### AC-013 — Espaço soca a parede para onde o boneco está virado

<!-- Alterado por be03-controles-armas-boneco: antes, andar contra a parede quebrava. -->

- **Dado** um jogador com 0 pontos de matéria, o soco selecionado e virado para uma parede logo acima dele
- **Quando** ele aperta Espaço
- **Então** a parede vira caminho e o jogador continua no mesmo lugar
- **E** o painel mostra "Pontos de matéria: 1"

#### AC-014 — Rocha da borda e bandeira não quebram

- **Dado** um jogador virado para a borda de rocha ou para uma bandeira, logo ao lado dela
- **Quando** ele aperta Espaço
- **Então** nada muda: o jogador fica no lugar, a rocha ou a bandeira continuam lá e ele não ganha ponto
- **E** a bandeira não tem colisão: dá para andar por cima dela (7281775)

#### AC-015 — Parede quebrada fica quebrada para todos

- **Dado** dois jogadores perto um do outro na caverna
- **Quando** um deles quebra uma parede que o outro enxerga
- **Então** o outro vê a parede virar caminho, sem recarregar a página

#### AC-016 — O soco inicial tem alcance 1 e um intervalo de 200 ms

<!-- Alterado por be07-ritmo-do-soco: o intervalo do soco era 100 ms. -->
<!-- be21-golpe-no-bloco: depois de acertar um bloco, o soco espera 300 ms (AC-241). -->

- **Dado** um jogador que acabou de dar um soco (Espaço) com o soco inicial (alcance 1, intervalo de 200 ms)
- **Quando** ele aperta Espaço de novo antes de passar 200 ms
- **Então** o segundo soco é ignorado e a parede seguinte continua inteira
- **E** depois de 200 ms o soco volta a funcionar
- **E** andar também respeita um intervalo mínimo de 100 ms entre passos

#### AC-024 — Jogadores podem ocupar a mesma célula

- **Dado** dois jogadores em células vizinhas
- **Quando** um anda para a célula do outro
- **Então** os dois ficam na mesma célula

### US-006 — Enxergar só ao redor

Como jogador, quero ver só o que está perto de mim e não ver através das
paredes, para que explorar a caverna seja parte do jogo.

#### AC-017 — A tela mostra só a região ao redor do jogador

<!-- Alterado por be09-interface-caverna: além da janela, a visão tem raio de 7 células (AC-097); os cantos da janela ficam escondidos. -->

- **Dado** um jogador na caverna
- **Quando** a tela da caverna é exibida
- **Então** ela mostra uma janela de 21 × 15 células com o jogador no centro

#### AC-018 — Não se vê através de paredes

- **Dado** um jogador cercado por paredes dentro da janela de visão
- **Quando** a tela é exibida
- **Então** as células atrás das paredes aparecem escuras (o servidor nem envia o que tem nelas)
- **E** as próprias paredes que bloqueiam a visão aparecem normalmente

#### AC-019 — Só aparecem os jogadores que estão à vista

- **Dado** dois jogadores na caverna separados por paredes
- **Quando** nenhum enxerga o outro
- **Então** nenhum dos dois aparece na tela do outro
- **E** assim que um caminho aberto liga os dois dentro da janela, eles passam a se ver

### US-007 — Seta para a bandeira inimiga

Como jogador, quero uma seta sempre apontando para a bandeira inimiga, para
saber para onde cavar mesmo sem enxergá-la.

#### AC-020 — Seta aponta para a bandeira inimiga

- **Dado** um jogador do time Vermelho na sua base
- **Quando** a tela da caverna é exibida
- **Então** a seta aponta para a direita, na direção da bandeira azul
- **E** quando o jogador se move, a seta é recalculada a partir da nova posição

## Fora de escopo

- Capturar, carregar ou devolver bandeiras, pontuação de partida e vitória.
- Usar os pontos de matéria (construir paredes, magias).
- Melhorar o alcance ou o ritmo do soco e outras armas (só o soco inicial existe).
- Combate entre jogadores, vida, dano.
- Controles de toque no celular.
- Memória do que já foi explorado (o que sai da visão volta a ficar escuro). Veio depois, em be09-interface-caverna (AC-099).
- Visão compartilhada entre jogadores do mesmo time.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-006 | A caverna fica sempre aberta: escolher um time coloca o jogador direto no mapa, sem botão de iniciar partida | confirmada | Usuário respondeu "Sempre aberto" em 2026-11-28 |
| ASM-007 | O mapa e as paredes quebradas persistem enquanto houver algum jogador com time; quando o último sai, um mapa novo é gerado | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-008 | O ritmo de ataque é um atributo da arma; o soco inicial tem alcance 1 e intervalo de 200 ms (era 100 ms; be07) | confirmada | Usuário: "Ritmo vai variar por arma, o soco inicial pode ser 100ms"; depois 200 ms em be07 |
| ASM-009 | Andar tem intervalo mínimo próprio de 100 ms, independente da arma | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-010 | Jogadores podem ocupar a mesma célula; a bandeira bloqueia passagem e não quebra | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-011 | Trocar de time leva o jogador para a base do novo time, mantendo os pontos de matéria | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-012 | O jogador nasce numa célula livre da base do seu time; a visão é calculada em linha reta a partir do centro do jogador, dentro da janela 21 × 15 | confirmada | Confirmada pelo usuário em 2026-11-28 |
| ASM-013 | Cada parede quebrada vale 1 ponto de matéria | confirmada | Confirmada pelo usuário em 2026-11-28 |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-005 | Como a partida começa? | respondida | Caverna sempre aberta; escolher o time entra no mapa |
| Q-006 | Como se quebra uma parede? | respondida | 1 soco quebra 1 bloco; alcance do soco poderá ser melhorado no futuro |
| Q-007 | O que o jogador enxerga? | respondida | Só a região ao redor, sem ver através de paredes |
| Q-008 | Chegar na bandeira inimiga faz algo agora? | respondida | Não, só o mapa nesta feature |
| Q-009 | Tamanho do mapa? | respondida | 100 × 60 células |
| Q-010 | Como são os buracos? | respondida | Pequenas cavernas de 2 a 6 células, ~5% do mapa |
| Q-011 | Como é a base? | respondida | Área aberta 5 × 5 com a bandeira no centro |
| Q-012 | Quais controles? | respondida | Teclado: WASD e setas |
