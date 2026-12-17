# Spec: Be57 reinício ao pontuar

> feature: be57-reinicio-ao-pontuar
> status: rascunho

## Contexto

Numa partida de várias bandeiras, o mapa vai ficando todo cavado e o ponto seguinte começa de onde o anterior
parou. O usuário pediu que cada ponto reinicie a rodada: os blocos de mineração voltam, as construções ficam e os
jogadores vão para as bases, sem perder a bandeira já capturada (o ponto no placar).

## Histórias

### US-177 — Começar de novo depois de cada ponto

Como jogador, quero que o mapa minerado se refaça e todos voltem para as bases quando um time pontuar, para que
cada ponto seja disputado desde o começo, sem perder o placar nem o que o time construiu.

#### AC-539 — Os blocos minerados voltam e as construções ficam

<!-- Alterado por be62-mapa-novo-ao-pontuar: minério e mineradora passam a nascer em outros lugares (antes tudo voltava como no começo da partida). -->

- **Dado** uma partida com blocos quebrados, blocos rachados, uma mina terrestre já explodida e construções dos times
- **Quando** um time marca um ponto que não encerra a partida
- **Então** nada continua cavado (os bolsões são os mesmos, com minério, mineradora e minas sorteados de novo) e os rachados voltam inteiros
- **E** as construções continuam onde estão, com a vida que tinham, e nenhum bloco volta em cima de uma delas

#### AC-540 — Todos vão para a própria base

- **Dado** jogadores dos dois times espalhados pelo mapa, um deles morto, e um tiro no ar
- **Quando** um time marca um ponto que não encerra a partida
- **Então** cada jogador aparece na base do próprio time, no chão, e o morto já renascido, mantendo itens e materiais
- **E** o tiro no ar, o dash e o empurrão em andamento acabam (ninguém é arrastado para fora da base)

#### AC-541 — O ponto fica no placar e as bandeiras ficam nas casas

- **Dado** os dois times com a bandeira um do outro na mão
- **Quando** um deles marca o ponto
- **Então** o placar guarda o ponto e as duas bandeiras estão nas casas dos donos, sem ninguém carregando
- **E** o outro time não ganha ponto por ter sido levado para a base

#### AC-542 — O ponto final não reinicia nada

- **Dado** um time a um ponto da meta
- **Quando** ele marca esse ponto
- **Então** a partida acaba como hoje, com o mapa e os jogadores onde estavam

#### AC-543 — O aviso do ponto conta o que aconteceu

<!-- Alterado por be62-mapa-novo-ao-pontuar: o texto falava em blocos minerados que voltaram. -->

- **Dado** um time que acabou de marcar um ponto sem encerrar a partida
- **Quando** os jogadores recebem o aviso
- **Então** o texto diz que todos voltaram para as bases e que o mapa voltou à sombra, com os recursos em outros lugares

## Documentação que muda

- be42, AC-422 e ASM-298 (ao pontuar "ninguém renasce e o mapa não muda"; a outra bandeira ficava onde estava).
- be11, ASM-070 (a parede rachada nunca se regenerava).
- `app/lib/notice-info.ts` (textos dos avisos do ponto) e o comentário do topo de `app/game/ctf.ts`.

## Fora de escopo

> Hoje (be62-mapa-novo-ao-pontuar) a mineradora muda de lugar e desliga a cada ponto, o que substitui o segundo
> item abaixo e a ASM-379.

- Reiniciar construções, armazém, materiais, inventário, vida de quem está vivo, lápides ou itens no chão.
- Mexer na missão da mineradora ou nos C4 plantados.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-373 | O gatilho é o ponto marcado (levar a bandeira até a própria casa), não o F que pega a bandeira | confirmada | Usuário escolheu "Ao marcar o ponto" em 2026-12-12 |
| ASM-374 | "Não perde a bandeira" é o ponto continuar no placar | confirmada | Mesma resposta de 2026-12-12 |
| ASM-375 | Se o outro time estava com a bandeira de quem pontuou, ela volta para casa (senão pontuaria na hora ao ser levado para a base) | aberta | — |
| ASM-376 | Quem estava morto renasce na hora, na base; o que ficou na lápide continua nela | aberta | — |
| ASM-377 | A vida de quem está vivo, os itens e os materiais não mudam | aberta | — |
| ASM-378 | C4 plantado, itens no chão e lápides ficam onde estão, mesmo que o bloco volte em cima (é preciso minerar de novo) | aberta | — |
| ASM-379 | A missão da mineradora segue as regras de sempre: levado para a base, o time sai do círculo e a perde se não voltar em 3 s | aberta | — |

## Perguntas em aberto

Nenhuma.
