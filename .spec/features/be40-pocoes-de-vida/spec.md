# Spec: Poções de vida (pequena, média e grande)

> feature: be40-pocoes-de-vida
> status: rascunho

## Contexto

O jogo não tem como recuperar vida antes de morrer e renascer. O usuário pediu um item de cura com três tamanhos,
que serve para o próprio jogador (clique do mouse) e para um aliado colado nele (tecla F, com o convite
"Aperte F para curar {nome_jogador}"):

| Parâmetro | Pequena | Média | Grande |
|---|---|---|---|
| Custo (materiais) | 10 | 20 | 30 |
| Tempo de aplicação | 800 ms | 800 ms | 800 ms |
| Ganho de velocidade | 0 | 0 | 0 |
| Ganho de dano | 0 | 0 | 0 |
| Ganho de vida | 25 | 50 | 100 |

Quem é curado solta bolhas verdes em volta do boneco e ouve-se uma lata de refrigerante abrindo. O ícone de cada
tamanho e as bolhas são da skill `pixel-art`; o som é da skill `gerar-audio`.

## Histórias

### US-134 — Comprar poções de vida na loja

Como jogador, quero comprar poções de vida de três tamanhos, para ter como me recuperar no meio da luta.

#### AC-405 — A loja vende as três poções com os números da tabela

<!-- Alterado por ajuste direto de 2026-12-12 (economia de ataque): preços 12, 25 e 50 (eram 20, 40 e 75 no código). -->

- **Dado** o catálogo da loja
- **Quando** se olha a aba "Poções"
- **Então** estão lá a Poção de Vida Pequena (12 materiais, cura 25), a Média (25, cura 50) e a Grande (50, cura 100), todas com aplicação de 800 ms e ganho de velocidade e de dano 0, e cada uma com uma descrição que diz esses números

#### AC-406 — Comprar uma poção põe ela na barra e cobra os materiais

- **Dado** um jogador com materiais e espaço livre
- **Quando** ele compra uma poção
- **Então** a poção vai para o primeiro espaço livre (como as armas), o preço sai dos materiais; sem materiais suficientes a compra é recusada e nada muda

#### AC-407 — Cada poção tem seu ícone na loja, na barra e no inventário

- **Dado** a folha de itens
- **Quando** a loja, a barra ou o inventário mostram uma poção
- **Então** aparece o ícone daquele tamanho (`pocao-vida-pequena`, `pocao-vida-media` ou `pocao-vida-grande`)

### US-135 — Curar a mim mesmo

Como jogador ferido, quero beber a poção com o clique do mouse, para recuperar vida.

#### AC-408 — Clique com a poção na mão cura depois de 800 ms e gasta a poção

- **Dado** um jogador com 40 de vida e a Poção de Vida Média na mão
- **Quando** ele clica com o botão esquerdo
- **Então** a vida continua 40 até passarem 800 ms; aí sobe para 90 e a poção some do espaço da barra; a vida nunca passa do máximo (com 80, a Grande deixa em 100)

#### AC-409 — Com a vida cheia a poção não é usada

- **Dado** um jogador com a vida no máximo e uma poção na mão
- **Quando** ele clica
- **Então** nada é gasto e a tela avisa "Sua vida já está cheia"

#### AC-410 — Trocar de item, soltar ou morrer antes do fim cancela sem gastar

- **Dado** um jogador aplicando uma poção (antes dos 800 ms)
- **Quando** ele troca o item da mão, solta a poção (G) ou morre
- **Então** a cura não acontece; trocando de item, a poção continua no espaço dela

#### AC-411 — A barra mostra o andamento da aplicação

- **Dado** um jogador aplicando uma poção
- **Quando** a tela desenha a barra
- **Então** o espaço da poção mostra a espera de 800 ms (o mesmo anel de espera das armas), indo de cheio a vazio

### US-136 — Curar um aliado

Como jogador, quero curar um companheiro de time colado em mim apertando F, para mantê-lo vivo na luta.

#### AC-412 — Perto de um aliado ferido aparece "Aperte F para curar {nome}"

- **Dado** um jogador com uma poção na mão e um aliado vivo e ferido a até 1 célula, no mesmo andar
- **Quando** a tela desenha o jogo
- **Então** aparece "Aperte F para curar Ana" (o nome do aliado); com o aliado a 2 células, de vida cheia, morto, de outro time ou sem poção na mão, o convite não aparece

#### AC-413 — F cura o aliado depois de 800 ms e gasta a poção

- **Dado** o convite de cura na tela para o aliado Ana, com 30 de vida, e a Poção Pequena na mão
- **Quando** o jogador aperta F
- **Então** depois de 800 ms Ana fica com 55 e a poção some; se Ana se afastar mais de 1 célula ou morrer antes, a cura é cancelada e a poção fica

#### AC-414 — Com o convite de cura, F cura em vez de abrir a loja ou o armazém, recarregar a torreta ou detonar o C4

- **Dado** o convite de cura na tela e, ao mesmo tempo, a loja, o armazém, a torreta ou um C4 plantado
- **Quando** o jogador aperta F
- **Então** F cura o aliado; os convites da loja, do armazém e da torreta somem enquanto o de cura aparece; sem convite de cura, F faz o que já fazia

### US-137 — Ver e ouvir a cura

Como jogador, quero ver e ouvir quando alguém é curado, para saber que a poção funcionou.

#### AC-415 — Quem é curado solta bolhas verdes em volta do boneco

- **Dado** um jogador que acabou de ser curado (por ele mesmo ou por um aliado)
- **Quando** a tela de qualquer jogador que o vê desenha o boneco
- **Então** a animação `bolhas-cura` (8 quadros, por cima do boneco) toca por 1 segundo a cada cura

#### AC-416 — Ouve-se a cura acontecer

- **Dado** um jogador que acabou de ser curado
- **Quando** a cura acontece
- **Então** o som de fim da cura (`cura-bolha-fim`, be43; antes a lata `cura-refrigerante`) toca na posição de quem foi curado, para quem estiver ao alcance dele (6 células)

## Fora de escopo

- Poções de velocidade ou de dano: os campos existem no catálogo (em 0), mas o efeito deles não entra (falta a duração).
- Curar inimigos, curar à distância ou curar vários aliados de uma vez.
- Empilhar várias poções num espaço só.
- Poções geradas pela IA da forja.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-281 | Cada poção comprada ocupa um espaço da barra e serve uma vez só; usada, o espaço fica vazio | aberta | — |
| ASM-282 | Durante os 800 ms o jogador pode andar; a cura só cai no fim. Cancela (sem gastar) se trocar de item, soltar a poção, morrer, ou se o aliado morrer ou se afastar | aberta | — |
| ASM-283 | "1 célula" = a célula do aliado é vizinha à do jogador (inclusive na diagonal) ou a mesma, no mesmo andar | aberta | — |
| ASM-284 | A cura não passa da vida máxima (com armadura de vida extra, o máximo dela). Vida cheia: o clique avisa "Sua vida já está cheia" e o aliado de vida cheia não ganha convite | aberta | — |
| ASM-285 | Com mais de um aliado ferido perto, o convite e o F valem para o mais perto | aberta | — |
| ASM-286 | Com o convite de cura, F cura antes de tudo (torreta, loja, armazém e C4); sem ele, F continua como antes | aberta | — |
| ASM-287 | Ganho de velocidade e de dano ficam no catálogo como 0 e não fazem nada nesta entrega | aberta | — |
| ASM-288 | A loja ganha a aba "Poções" (categoria `pocao`); nomes "Poção de Vida Pequena/Média/Grande", ids `pocao-vida-pequena`, `pocao-vida-media`, `pocao-vida-grande` | aberta | — |
| ASM-289 | As bolhas duram 1 s e todos que veem o boneco veem as bolhas; o som `cura-refrigerante` é ouvido até 6 células | aberta | — |
| ASM-290 | Ícones das poções em vermelho (a bateria já é verde); o verde fica só nas bolhas | aberta | — |
| ASM-291 | Até o usuário aprovar uma variação do refrigerante na skill gerar-audio, `cura-refrigerante` toca o som de troca de item (aprovado), mais agudo | confirmada | Em 2026-12-01 o usuário aprovou a `cura-refrigerante-v1`, que passou a tocar na cura (be43). |

## Perguntas em aberto

Nenhuma.
