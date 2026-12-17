# Spec: Disparo e munição

> feature: be08-disparo-municao
> status: rascunho

## Contexto

Na be05 toda arma "dispara" na hora: o braço estica e a primeira parede dentro
do alcance quebra, sem nada voando. Para o jogador, a arma de disparo parece não
funcionar. Esta feature cria projéteis de verdade para as armas de distância
(projétil, explosiva, raio, área): o servidor os simula voando célula a célula,
e todos que os enxergam os veem passar. Essas armas passam a ter munição, que
se repõe com pontos de matéria pela tecla R.

## Histórias

### US-023 — Disparar uma arma de distância

Como jogador, quero ver o tiro sair da minha arma e voar até a parede, para
sentir que a arma de disparo funciona.

#### AC-073 — Espaço solta um projétil que voa pela caverna

- **Dado** um jogador com uma arma de distância pronta e carregada, virado para um corredor
- **Quando** ele aperta Espaço
- **Então** aparece um projétil na célula à frente dele, que anda uma célula por vez na direção do boneco, na velocidade da arma (projectile_speed, mínimo 4 células por segundo)
- **E** o braço do boneco estica como no soco

#### AC-074 — O projétil quebra a primeira parede e dá matéria a quem atirou

- **Dado** um projétil voando para uma parede dentro do alcance da arma
- **Quando** ele chega à parede
<!-- Alterado pelo commit cb6ac7e (sniper, binóculo, machado e shotgun): tiro não quebra bloco; só soco, Picareta e C4 quebram. -->
- **Então** o projétil some na parede, que fica inteira, e quem atirou não ganha matéria

#### AC-075 — O projétil some no alcance máximo ou em rocha, bandeira e borda

- **Dado** um projétil de uma arma de alcance 3 num corredor sem parede
- **Quando** ele percorre 3 células
- **Então** ele some sem quebrar nada
- **E** ao encontrar rocha, bandeira ou a borda do mapa antes disso, ele some sem quebrar

#### AC-076 — Quem enxerga vê o projétil voando

- **Dado** dois jogadores que se enxergam
- **Quando** um deles dispara
- **Então** o outro vê o projétil nas células por onde ele passa (com o desenho do tipo da arma)

#### AC-077 — Soco e corpo a corpo continuam como antes

- **Dado** um jogador com o soco ou uma arma corpo a corpo selecionada
- **Quando** ele aperta Espaço
- **Então** não sai projétil nem se gasta munição; o golpe quebra a parede na hora, como na be05

### US-024 — Munição comprada com matéria

Como jogador, quero que a arma de distância tenha munição e que eu pague
matéria para recarregar, para que tiro forte tenha custo.

#### AC-078 — A arma nasce carregada e cada tiro gasta 1

- **Dado** um jogador que acabou de conseguir uma arma de distância com 6 tiros por carga
- **Quando** ele dispara uma vez
- **Então** o espaço da arma na barra mostra 5/6 (antes do tiro mostrava 6/6)

#### AC-079 — Sem munição a arma não dispara e avisa como recarregar

- **Dado** um jogador com uma arma de distância com 0 tiros, cuja recarga custa 3 pontos
- **Quando** ele aperta Espaço
- **Então** nenhum projétil sai e a tela mostra "Sem munição — aperte R (3 pontos de matéria)"

#### AC-080 — R gasta matéria e enche a carga

- **Dado** um jogador com 5 pontos de matéria e a arma de distância selecionada em 1/6, com recarga de 3 pontos
- **Quando** ele aperta R
- **Então** a arma fica em 6/6 e ele fica com 2 pontos de matéria

#### AC-081 — R sem matéria suficiente não recarrega

- **Dado** um jogador com 2 pontos de matéria e a arma de distância em 0/6, com recarga de 3 pontos
- **Quando** ele aperta R
- **Então** a tela mostra "Sem matéria para munição", a arma continua 0/6 e os pontos continuam 2
- **E** com a carga cheia, R não faz nada nem cobra

### US-026 — Armas que quebram uma área

Como jogador, quero que a picareta "5 por 5" quebre um quadrado inteiro e que a
bazuca exploda, para que a arma faça no mapa o que eu pedi.

#### AC-085 — O raio de impacto quebra um quadrado em volta do ponto atingido

- **Dado** um jogador com uma picareta de raio de impacto 2, virado para uma parede
- **Quando** ele bate na parede
- **Então** todas as paredes do quadrado 5 × 5 centrado na parede atingida quebram, e ele ganha 1 ponto de matéria por parede quebrada
- **E** rocha, bandeira e caminho dentro do quadrado não mudam

#### AC-086 — A explosão quebra a área na forma da arma

- **Dado** uma arma com explosão ligada e raio de explosão 2
- **Quando** o golpe ou o projétil para (numa parede, em rocha, na borda ou no fim do alcance)
- **Então** as paredes na área da explosão em volta desse ponto quebram (1 ponto de matéria cada): círculo = distância até 2; quadrado = 5 × 5; cone = só as células à frente, na direção do disparo
- **E** sem explosão ligada, o raio de explosão não quebra nada

## Fora de escopo

- Dano e efeitos em jogadores (projéteis atravessam outros jogadores).
- Trajetória curva/espiral, aceleração, ricochete, divisão, perseguição e os
  demais parâmetros de movimento do projétil.
- Dano de explosão e de impacto em jogadores, atraso da explosão, reações em
  cadeia e onda de choque.
- Projéteis colidindo entre si.
- Munição para soco e armas corpo a corpo.
- Recarga automática por tempo.
- Reestilização visual da caverna (é da be09).

## Suposições

<!-- Valores de hoje (ajuste direto de 2026-12-12, economia de ataque): a parede roxa quebrada vale 1 ponto de matéria e o bloco escuro vale 2. -->

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-045 | O disparo é um projétil visível simulado no servidor, em linha reta, que quebra a primeira parede | confirmada | Usuário em 2026-11-28 |
| ASM-046 | A munição é comprada com matéria pela tecla R: ammo_capacity tiros por carga, ammo_cost pontos por recarga completa | confirmada | Usuário em 2026-11-28 |
| ASM-047 | Só armas de distância (projétil, explosiva, raio, área) usam munição; soco e corpo a corpo são infinitos | confirmada | Usuário em 2026-11-28 |
| ASM-049 | Para mover os projéteis, o servidor ganha um relógio de jogo: a cada 50 ms avança os projéteis e reenvia as views a quem os enxerga | aberta | — |
| ASM-050 | A velocidade do projétil é projectile_speed (células por segundo), com mínimo de 4 e máximo de 30; arma de distância com velocidade 0 usa o mínimo | aberta | — |
| ASM-051 | Limites novos: ammo_capacity de 0 a 50 (o soco tem 0), ammo_cost de 0 a 50; arma de distância fica com no mínimo 1 em cada; a arma nasce carregada | aberta | — |
| ASM-052 | O projétil atravessa outros jogadores (combate fica para outra feature) e a cadência continua limitada pelo cooldown da arma | aberta | — |
| ASM-053 | A recarga gasta do saldo de pontos de matéria | aberta | — |
| ASM-055 | Cada parede quebrada pela área (impacto ou explosão) vale 1 ponto de matéria | confirmada | Usuário em 2026-11-28 |
| ASM-056 | Impacto quebra um quadrado de lado 2r + 1; a explosão usa explosion_shape (círculo pela distância, quadrado, cone de 90° à frente); as duas áreas somam | confirmada | Usuário em 2026-11-28 |
| ASM-057 | A explosão acontece onde o golpe ou o projétil para, inclusive no fim do alcance; o raio de impacto só vale quando uma parede é atingida | aberta | — |
| ASM-054 | Na tela, a be08 só acrescenta componentes (projétil, munição), porque a be09 reestiliza os componentes da caverna ao mesmo tempo | aberta | — |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-029 | Como deve ser o disparo de uma arma de distância? | respondida | Projétil visível voando |
| Q-030 | Como funciona a munição? | respondida | Comprada com matéria |
| Q-031 | Quais armas usam munição? | respondida | Só as de distância |
| Q-033 | Como o jogador repõe a munição? | respondida | Tecla R repõe a carga |
| Q-035 | De onde parte a be08? | respondida | Da main com a be07 mesclada |
| Q-036 | Quanto rende de matéria a quebra em área? | respondida | 1 ponto por parede quebrada |
| Q-037 | Qual o formato da área quebrada? | respondida | Impacto quadrado; explosão pela forma da arma |
