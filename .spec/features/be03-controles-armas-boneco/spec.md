# Spec: Controles, barra de armas e boneco

> feature: be03-controles-armas-boneco
> status: auditada

## Contexto

Na caverna o jogador anda com WASD/setas, mas bater precisa ser uma ação própria
(Espaço) feita com a arma selecionada numa barra de armas, trocada por números e
pela rodinha do mouse. A caverna passa a ocupar a tela e cada jogador vira um
boneco — quadrado com rosto, braços e pernas — que olha para onde vira, anda,
estica o braço ao bater e segura a arma em uso. Esta feature também altera
critérios de be02-mapa-caverna (AC-013, AC-014 e AC-016): socar deixa de ser
"andar contra a parede".

## Histórias

### US-008 — Bater com Espaço

Como jogador, quero bater com a tecla Espaço na direção para onde estou virado,
para controlar quando quebro uma parede.

#### AC-025 — Sem arma corpo a corpo, andar contra a parede só bloqueia e vira o boneco

<!-- Alterado por be06-golpe-automatico: com arma corpo a corpo, encostar quebra (AC-064). -->

- **Dado** um jogador virado para a direita, com um espaço vazio selecionado na barra e uma parede logo acima dele
- **Quando** ele aperta W
- **Então** ele continua no mesmo lugar e a parede continua inteira, sem ponto de matéria
- **E** o boneco passa a olhar para cima

#### AC-037 — Soco no ar anima mas não quebra nada

- **Dado** um jogador virado para uma célula vazia
- **Quando** ele aperta Espaço
- **Então** o braço do boneco estica, nada no mapa muda e ele não ganha ponto
- **E** o intervalo do soco (200 ms, be07) vale do mesmo jeito

### US-009 — Barra de armas

Como jogador, quero uma barra de armas que troco pelos números e pela rodinha do
mouse, para escolher com o que vou bater.

#### AC-026 — Barra com 9 espaços e o soco no primeiro

- **Dado** um jogador que acabou de entrar na caverna
- **Quando** a tela da caverna é exibida
- **Então** aparece uma barra de armas com 9 espaços numerados de 1 a 9
- **E** o espaço 1 tem o Soco e já está selecionado; os demais estão vazios

#### AC-027 — Teclas 1 a 9 selecionam o espaço

- **Dado** um jogador com o espaço 1 selecionado
- **Quando** ele aperta a tecla 4
- **Então** o espaço 4 fica selecionado na barra

#### AC-028 — Rodinha do mouse passa para o próximo ou o anterior

- **Dado** um jogador com o espaço 9 selecionado
- **Quando** ele gira a rodinha para baixo
- **Então** o espaço 1 fica selecionado
- **E** girando para cima a partir do espaço 1, o espaço 9 fica selecionado

#### AC-029 — Espaço vazio na barra não bate

- **Dado** um jogador virado para uma parede com um espaço vazio selecionado na barra
- **Quando** ele aperta Espaço
- **Então** a parede continua inteira e ele não ganha ponto

### US-010 — Caverna em tela cheia

Como jogador, quero que a caverna ocupe a tela ao entrar num time, para jogar
sem a lista de times atrapalhando.

#### AC-030 — Escolher o time deixa só a caverna na tela

- **Dado** um jogador na sala, sem time
- **Quando** ele escolhe um time
- **Então** a caverna ocupa a tela e a lista de times deixa de aparecer
- **E** um botão "Trocar de time" fica disponível

#### AC-031 — Trocar de time pela caverna

- **Dado** um jogador do time Vermelho na caverna
- **Quando** ele clica em "Trocar de time" e escolhe o time Azul
- **Então** a lista de times se fecha e ele aparece na base azul

### US-011 — Boneco do jogador

Como jogador, quero ver cada jogador como um boneco com rosto, braços e pernas
que se mexe e segura a arma, para sentir o movimento e saber o que cada um faz.

#### AC-032 — Cada jogador é um boneco com nome e faixa do time

- **Dado** dois jogadores, um de cada time, que se enxergam
- **Quando** a tela da caverna é exibida
- **Então** cada um aparece como um boneco quadrado com rosto, dois braços e duas pernas, com o username acima
- **E** a faixa na cabeça do boneco tem a cor do time (vermelha ou azul)

#### AC-033 — O rosto olha para onde o boneco virou

- **Dado** um jogador do time Vermelho que acabou de entrar (nasce olhando para a direita, rumo ao inimigo; o Azul nasce olhando para a esquerda)
- **Quando** ele aperta S
- **Então** o rosto do boneco passa a olhar para baixo, na tela dele e na de quem o enxerga

#### AC-034 — As pernas alternam ao andar

- **Dado** um jogador parado
- **Quando** ele dá um passo
- **Então** as pernas do boneco trocam de posição por cerca de 200 ms, e a cada novo passo trocam de novo

#### AC-035 — O braço estica ao bater

- **Dado** um jogador com o soco selecionado
- **Quando** ele aperta Espaço
- **Então** o braço que segura a arma estica na direção do golpe por cerca de 150 ms e depois volta

#### AC-036 — A arma selecionada aparece na mão

- **Dado** um jogador com o soco selecionado
- **Quando** a tela da caverna é exibida
- **Então** a mão do lado para onde ele olha segura um punho (o desenho do soco), visível também para quem o enxerga
- **E** com um espaço vazio selecionado a mão fica vazia

## Fora de escopo

- Novas armas, melhorar alcance ou ritmo do soco.
- Controles de toque no celular.
- Sons e efeitos visuais além das poses do boneco.
- Dano em outros jogadores.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-014 | Andar contra parede, rocha ou bandeira só bloqueia; o Espaço bate na direção para onde o boneco está virado (be06: com arma corpo a corpo, encostar na parede quebra) | confirmada | Usuário em 2026-11-28; revista em be06 |
| ASM-015 | A barra tem 9 espaços; o espaço 1 é o soco e os outros ficam vazios até existirem armas | confirmada | Usuário em 2026-11-28 |
| ASM-016 | Rodinha para baixo vai para o próximo espaço, para cima para o anterior, com volta do 9 ao 1 e do 1 ao 9 | confirmada | Usuário em 2026-11-28 |
| ASM-017 | O boneco nasce virado para o inimigo (Vermelho à direita, Azul à esquerda) e tentar andar bloqueado também vira o boneco | confirmada | Usuário em 2026-11-28 |
| ASM-018 | Soco no ar estica o braço, respeita o intervalo da arma e não quebra nem dá ponto | confirmada | Usuário em 2026-11-28 |
| ASM-019 | O corpo do boneco é neutro e igual para todos; o time aparece numa faixa na cabeça; o username fica acima de todos os bonecos | confirmada | Usuário em 2026-11-28 |
| ASM-020 | A seleção da barra e a direção do boneco são guardadas no servidor (os outros jogadores veem a arma na mão e para onde ele olha) | confirmada | Diretriz do CLAUDE.md: o servidor é a autoridade do estado da partida |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-013 | Com o Espaço para bater, andar contra a parede ainda quebra? | respondida | Não, só bloqueia |
| Q-014 | Como funciona a troca de armas por números e rodinha? | respondida | Barra de 9 espaços |
| Q-015 | O que é "entrar na sala ao entrar em um time"? | respondida | Ao escolher o time, a caverna ocupa a tela |
| Q-016 | Como a arma aparece na mão? | respondida | Desenho pequeno na mão, visível para todos |
| Q-017 | Como diferenciar os times no boneco? | respondida | Faixa na cabeça na cor do time |
