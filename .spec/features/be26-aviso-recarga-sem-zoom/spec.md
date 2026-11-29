# Spec: Be26 aviso recarga sem zoom

> feature: be26-aviso-recarga-sem-zoom
> status: pronta

## Contexto

Bug: quando a munição acaba, o aviso "Sem munição: aperte R" (be23) aparece
em cima das barras de status, dentro do rodapé. Ele entra no fluxo do layout:
o rodapé cresce, a área da caverna (o que sobra da altura da tela) encolhe e o
canvas é redesenhado menor — parece um zoom out. Ao recarregar, o aviso some
e a caverna volta ao tamanho anterior (zoom in).

## Histórias

### US-086 — O aviso de recarga não mexe no tamanho da caverna

Como jogador, quero ver o aviso de "sem munição" sem que a caverna mude de
tamanho, para não perder a noção de distância no meio do combate.

#### AC-278 — O aviso de recarga aparece por cima, sem ocupar espaço no rodapé

- **Dado** que o jogador está com uma arma de distância com munição
- **Quando** a munição acaba e o aviso "Sem munição: aperte R" aparece
- **Então** o aviso fica logo acima das barras, por cima da caverna, sem ocupar espaço no rodapé (fica fora do fluxo do layout: posição absoluta dentro da faixa das barras, que tem posição relativa) — o rodapé não cresce e a caverna não encolhe

## Fora de escopo

- Mudar o texto, a cor ou o momento do aviso (be23).
- Outros elementos do rodapé que mudam de altura (ex.: mensagens de erro da forja).

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-177 | A "mensagem de recarga" do pedido é o aviso "Sem munição: aperte R" das barras de status (be23), o único aviso de recarga que aparece na tela da caverna | confirmada | Conferido no código: é o único aviso de recarga renderizado na tela da caverna (o `AmmoStatus` da be08 não é usado na página) |
| ASM-178 | O aviso pode ficar por cima da borda de baixo da caverna (sobreposto), já que o rodapé tem fundo em degradê e fica acima dela | aberta | — |

## Perguntas em aberto

Nenhuma.
