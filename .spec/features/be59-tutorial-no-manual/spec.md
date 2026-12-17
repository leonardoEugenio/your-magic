# Spec: Be59 tutorial no manual

> feature: be59-tutorial-no-manual
> status: rascunho

## Contexto

O manual (a estante da casa) só tem texto e fotos paradas. O usuário pediu um tutorial animado, com balões,
que explique cada regra do jogo, incluindo as habilidades secundárias, o tiro e a lápide.

## Histórias

### US-179 — Aprender as regras vendo

Como jogador novo, quero ver cada regra encenada no manual com um balão explicando, para entender o jogo
antes de entrar numa partida.

#### AC-547 — O manual encena cada regra

- **Dado** o manual aberto
- **Quando** o jogador passa pelas páginas
- **Então** há uma cena animada para objetivo, bandeira, mineração, loja, espada (e dash), machado (e giro),
  arco, tiro e luneta, C4 e mina, vida (poção e armadura), base, torre, mineradora, lápide e visão
- **E** cada cena é o próprio jogo rodando: as mesmas regras, o mesmo desenho, as mesmas animações e o mesmo balão

#### AC-548 — Os balões contam a regra passo a passo
<!-- Alterado por ajuste direto em 2026-12-12: os convites de ação do jogo deixaram de aparecer nas cenas (apareciam junto do balão do tutorial) -->

- **Dado** uma cena aberta
- **Quando** o tempo passa, ou o jogador usa os botões
- **Então** o balão mostra o texto do passo, apontando para quem a cena está mostrando
- **E** o jogador pode pausar, voltar e avançar um passo
- **E** esse é o único balão da cena: os convites de ação do jogo ("F: …") não aparecem

#### AC-549 — Os números do tutorial são os do jogo

- **Dado** os preços, danos e tempos definidos nas regras do jogo
- **Quando** o tutorial é lido
- **Então** os balões mostram esses mesmos valores (lidos do código, não copiados)

## Documentação que muda

- `app/components/menu/game-manual.tsx`: os textos fixos das páginas e a lista de teclas passam a acompanhar
  as cenas. Nenhum critério de aceite antigo descreve o conteúdo do manual.

## Fora de escopo

- Tutorial jogável dentro da partida.
- Ajuste de volume próprio do manual (as cenas usam os sons dos bonecos do jogo).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-383 | "Animação no manual" é o próprio jogo rodando em miniatura no navegador, não um vídeo ou GIF | confirmada | O usuário pediu animações e balões iguais aos do jogo |
| ASM-384 | As fotos paradas antigas saem do manual (fica só a da loja); os arquivos continuam em public/manual | aberta | — |

## Perguntas em aberto

Nenhuma.
